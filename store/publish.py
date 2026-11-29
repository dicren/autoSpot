#!/usr/bin/env python3
"""Publish the store listing (text and images) through the Play Developer API.

Reads the copy from `store/listing/<locale>/` and the images from `store/brand/`
and `store/screenshots/`, then sends everything in one *edit*: if anything fails,
the edit is discarded and nothing reaches the store.

    python3 store/publish.py --dry-run      # files, sizes and languages, no API calls
    python3 store/publish.py --text         # titles and descriptions only
    python3 store/publish.py --images       # icon, feature graphics and screenshots only

The service account is read from `~/.config/play/service-account.json` (the same JSON
that lives in the GitHub secret) and only needs the Play Developer API scope.
"""
from __future__ import annotations

import argparse
import base64
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = "com.dicren.autospot"
KEY_FILE = Path.home() / ".config/play/service-account.json"
SCOPE = "https://www.googleapis.com/auth/androidpublisher"
BASE = f"https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PACKAGE}"

# Folder name in this repo -> language code in the Play Console.
PLAY_LANGUAGE = {
    "en-US": "en-US",
    "en-GB": "en-GB",
    "es": "es-ES",
    "es-419": "es-419",
    "de": "de-DE",
    "fr": "fr-FR",
    "it": "it-IT",
    "ja": "ja-JP",
    "ko": "ko-KR",
    "ru": "ru-RU",
    "zh": "zh-CN",
}

DEFAULT_LANGUAGE = "en-US"
ICON = ROOT / "app/src/main/ic_launcher-playstore.png"


def folder(language: str) -> str:
    for repo, play in PLAY_LANGUAGE.items():
        if play == language:
            return repo
    raise KeyError(language)


def token() -> str:
    info = json.loads(KEY_FILE.read_text())

    def b64(data: bytes) -> str:
        return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

    now = int(time.time())
    header = b64(json.dumps({"alg": "RS256", "typ": "JWT"}).encode())
    claims = b64(
        json.dumps(
            {
                "iss": info["client_email"],
                "scope": SCOPE,
                "aud": "https://oauth2.googleapis.com/token",
                "iat": now,
                "exp": now + 3600,
            }
        ).encode()
    )
    key = serialization.load_pem_private_key(info["private_key"].encode(), password=None)
    signature = key.sign(f"{header}.{claims}".encode(), padding.PKCS1v15(), hashes.SHA256())
    body = urllib.parse.urlencode(
        {
            "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
            "assertion": f"{header}.{claims}.{b64(signature)}",
        }
    ).encode()
    request = urllib.request.Request(
        "https://oauth2.googleapis.com/token",
        data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.loads(response.read())["access_token"]


def call(method: str, url: str, access: str, payload: dict | None = None, raw: bytes | None = None,
         content_type: str = "application/json") -> dict:
    data = None
    headers = {"Authorization": f"Bearer {access}"}
    if raw is not None:
        data = raw
        headers["Content-Type"] = content_type
    elif payload is not None:
        data = json.dumps(payload).encode()
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            body = response.read()
            return json.loads(body) if body else {}
    except urllib.error.HTTPError as error:
        detail = error.read().decode(errors="replace")[:500]
        raise SystemExit(f"{method} {url} -> {error.code}\n{detail}") from None


def listing_files(language: str) -> dict[str, str]:
    folder_path = ROOT / "store/listing" / folder(language)
    return {
        "title": (folder_path / "title.txt").read_text(encoding="utf-8").strip(),
        "shortDescription": (folder_path / "short_description.txt").read_text(encoding="utf-8").strip(),
        "fullDescription": (folder_path / "full_description.txt").read_text(encoding="utf-8").strip(),
    }


def images_for(language: str, seven_inch: bool) -> list[tuple[str, Path]]:
    repo = folder(language)
    images = [
        ("featureGraphic", ROOT / f"store/brand/feature-graphic-{repo}.png"),
    ]
    images += [
        ("phoneScreenshots", path)
        for path in sorted((ROOT / "store/screenshots" / repo).glob("0*.png"))
    ]
    images += [
        ("tenInchScreenshots", path)
        for path in sorted((ROOT / "store/screenshots/tablet" / repo).glob("0*.png"))
    ]
    if seven_inch:
        images += [
            ("sevenInchScreenshots", path)
            for path in sorted((ROOT / "store/screenshots/tablet" / repo).glob("0*.png"))
        ]
    return images


def check_files(seven_inch: bool) -> None:
    missing = []
    if not ICON.exists():
        missing.append(ICON)
    for language in PLAY_LANGUAGE.values():
        for field, value in listing_files(language).items():
            if not value:
                missing.append(ROOT / "store/listing" / folder(language) / f"{field}.txt")
        for _, path in images_for(language, seven_inch):
            if not path.exists():
                missing.append(path)
    if missing:
        raise SystemExit("Missing files:\n  " + "\n  ".join(str(path) for path in missing))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="validate and print, touch nothing")
    parser.add_argument("--text", action="store_true", help="only titles and descriptions")
    parser.add_argument("--images", action="store_true", help="only the graphics")
    parser.add_argument("--seven-inch", action="store_true", help="also fill the 7-inch slot")
    args = parser.parse_args()
    if not args.text and not args.images:
        args.text = args.images = True

    check_files(args.seven_inch)

    if args.dry_run:
        total = 0
        print(f"{PACKAGE}: {len(PLAY_LANGUAGE)} locales")
        for language in PLAY_LANGUAGE.values():
            files = images_for(language, args.seven_inch) if args.images else []
            size = sum(path.stat().st_size for _, path in files) + (ICON.stat().st_size if ICON and language == DEFAULT_LANGUAGE else 0)
            total += size
            print(f"  {language:7} text {len(listing_files(language)['fullDescription']):5} chars · {len(files):2} images · {size / 1e6:5.1f} MB")
        print(f"total images to upload: {total / 1e6:.1f} MB")
        return

    access = token()
    edit = call("POST", f"{BASE}/edits", access)
    edit_id = edit["id"]
    print(f"edit {edit_id}")

    try:
        if args.text:
            for language in PLAY_LANGUAGE.values():
                call("PUT", f"{BASE}/edits/{edit_id}/listings/{language}", access,
                     payload={"language": language, **listing_files(language)})
                print(f"  {language:7} text")

        if args.images:
            upload = f"https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/{PACKAGE}/edits/{edit_id}"
            # The icon is app-wide: one upload, in the default language.
            call("POST", f"{upload}/listings/{DEFAULT_LANGUAGE}/icon?uploadType=media", access,
                 raw=ICON.read_bytes(), content_type="image/png")
            print(f"  {DEFAULT_LANGUAGE:7} icon")
            for language in PLAY_LANGUAGE.values():
                for image_type, path in images_for(language, args.seven_inch):
                    call("POST", f"{upload}/listings/{language}/{image_type}?uploadType=media", access,
                         raw=path.read_bytes(), content_type="image/png")
                print(f"  {language:7} images")

        result = call("POST", f"{BASE}/edits/{edit_id}:commit", access)
        print(f"committed: {result.get('id')}")
    except SystemExit:
        call("DELETE", f"{BASE}/edits/{edit_id}", access)
        print("edit discarded: nothing was published", file=sys.stderr)
        raise


if __name__ == "__main__":
    main()
