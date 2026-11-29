#!/usr/bin/env python3
"""Drive the app on the emulator and capture the six Play Store screens.

The app is never modified for the screenshots: the script installs the debug
APK, seeds a database per locale, walks the UI with adb input and saves a raw
1080x2340 PNG per screen. `render_screens.py` composes those with the branding.

    python3 store/screenshots/tools/capture.py --locales en-US en-GB

Requires a booted emulator (`autospot37`), the debug APK built and `adb` in PATH.
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ElementTree
from dataclasses import dataclass
from pathlib import Path

from cities import CITIES

ROOT = Path(__file__).resolve().parents[3]
RES = ROOT / "app/src/main/res"
RAW = ROOT / "store/screenshots/raw"
RAW_TABLET = ROOT / "store/screenshots/raw-tablet"
# Chosen in main(); phone captures and tablet captures live side by side.
DEVICE_RAW = RAW
TMP = Path("/tmp/opencode/screenshots")
PACKAGE = "com.dicren.autospot"
APK = ROOT / "app/build/outputs/apk/debug/app-debug.apk"

PERMISSIONS = [
    "android.permission.ACCESS_FINE_LOCATION",
    "android.permission.ACCESS_COARSE_LOCATION",
    "android.permission.ACCESS_BACKGROUND_LOCATION",
    "android.permission.BLUETOOTH_CONNECT",
    "android.permission.POST_NOTIFICATIONS",
]

RESOURCE_FOLDER = {
    "en": "values",
    "es": "values-es",
    "en-US": "values-en-rUS",
    "en-GB": "values-en-rGB",
    "es-419": "values-b+es+419",
}


def adb(*args: str, check: bool = True, timeout: int = 120) -> str:
    result = subprocess.run(
        ["adb", *args], capture_output=True, text=True, timeout=timeout
    )
    if check and result.returncode != 0:
        raise RuntimeError(f"adb {' '.join(args)} failed: {result.stderr.strip()}")
    return result.stdout


@dataclass
class Node:
    text: str
    desc: str
    resource_id: str
    bounds: tuple[int, int, int, int]

    @property
    def center(self) -> tuple[int, int]:
        left, top, right, bottom = self.bounds
        return (left + right) // 2, (top + bottom) // 2


def dump() -> list[Node]:
    adb("shell", "uiautomator", "dump", "/sdcard/ui.xml", check=False)
    xml = adb("shell", "cat", "/sdcard/ui.xml")
    start = xml.find("<?xml")
    if start < 0:
        return []
    root = ElementTree.fromstring(xml[start:])
    nodes: list[Node] = []
    for element in root.iter("node"):
        bounds = element.get("bounds", "")
        match = re.match(r"\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]", bounds)
        if not match:
            continue
        nodes.append(
            Node(
                text=element.get("text", ""),
                desc=element.get("content-desc", ""),
                resource_id=element.get("resource-id", ""),
                bounds=tuple(int(value) for value in match.groups()),
            )
        )
    return nodes


def find(
    nodes: list[Node],
    *,
    desc: str | None = None,
    text: str | None = None,
    resource_id: str | None = None,
) -> Node | None:
    for node in nodes:
        if desc is not None and node.desc == desc:
            return node
        if text is not None and node.text == text:
            return node
        if resource_id is not None and node.resource_id == resource_id:
            return node
    return None


def wait_for(
    *,
    desc: str | None = None,
    text: str | None = None,
    resource_id: str | None = None,
    timeout: float = 30,
) -> Node:
    deadline = time.time() + timeout
    while time.time() < deadline:
        node = find(dump(), desc=desc, text=text, resource_id=resource_id)
        if node is not None:
            return node
        time.sleep(0.7)
    raise RuntimeError(f"Timed out waiting for desc={desc!r} text={text!r} id={resource_id!r}")


def tap(*, desc: str | None = None, text: str | None = None, node: Node | None = None) -> None:
    if node is None:
        node = wait_for(desc=desc, text=text)
    x, y = node.center
    adb("shell", "input", "tap", str(x), str(y))


def shot(locale: str, name: str) -> Path:
    target = DEVICE_RAW / locale / f"{name}.png"
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("wb") as handle:
        subprocess.run(["adb", "exec-out", "screencap", "-p"], stdout=handle, check=True)
    print(f"  captured {target.relative_to(ROOT)}")
    return target


def screen_size() -> tuple[int, int]:
    out = adb("shell", "wm", "size")
    match = re.search(r"(\d+)x(\d+)", out.splitlines()[-1])
    if not match:
        raise RuntimeError(f"could not read the screen size from {out!r}")
    return int(match.group(1)), int(match.group(2))


def drag(start: Node, dy: float) -> None:
    """Swipe up from the centre of a node, by a fraction of the screen height."""
    width, height = screen_size()
    x, y = start.center
    adb(
        "shell", "input", "swipe",
        str(x), str(y), str(x), str(int(y - height * dy)), "350",
    )


def localized(locale: str, key: str) -> str:
    folder = RESOURCE_FOLDER.get(locale, f"values-{locale}")
    xml = (RES / folder / "strings.xml").read_text(encoding="utf-8")
    match = re.search(rf'<string name="{key}">(.*?)</string>', xml, re.S)
    if not match:
        raise RuntimeError(f"{key} missing from {folder}")
    value = match.group(1)
    return (
        value.replace("\\'", "'")
        .replace("&amp;", "&")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
    )


CITY_ZONES = {locale: data["timezone"] for locale, data in CITIES.items()}
# The text the map card shows for the newest spot (street + locality); waiting for
# it proves Room, the card and the map are all up.
CITY_ZOOM = {
    locale: f"{data['places'][0]['street']}, {data['places'][0]['locality']}"
    for locale, data in CITIES.items()
}


def reset_system_ui() -> None:
    """Leave the real status bar alone.

    Demo mode was tried first and is not usable here: its icons are drawn white
    regardless of the bar appearance (invisible over the light map) and its
    network command left a stray glyph. The real bar already shows a clean clock,
    the mobile signal and the battery, and the monitor's own notification is
    suppressed with an app-op.
    """
    adb("shell", "am", "broadcast", "-a", "com.android.systemui.demo", "-e", "command", "exit", check=False)
    adb("shell", "svc", "wifi", "disable", check=False)


def prepare(locale: str) -> None:
    adb("shell", "service", "call", "alarm", "3", "s16", CITY_ZONES[locale], check=False)
    # pm clear also drops the per-app locale, so it has to be set afterwards.
    adb("shell", "pm", "clear", PACKAGE, check=False)
    adb("shell", "cmd", "locale", "set-app-locales", PACKAGE, "--locales", locale)
    for permission in PERMISSIONS:
        adb("shell", "pm", "grant", PACKAGE, permission, check=False)
    # The monitor notification is not part of the screenshots.
    adb("shell", "cmd", "appops", "set", PACKAGE, "POST_NOTIFICATION", "ignore", check=False)


def stop() -> None:
    adb("shell", "am", "force-stop", PACKAGE, check=False)


def start() -> None:
    adb("shell", "am", "start", "-n", f"{PACKAGE}/.MainActivity")


def pull_database() -> None:
    for suffix in ("", "-wal", "-shm"):
        source = f"databases/parking_database{suffix}"
        with (TMP / f"pulled{suffix}").open("wb") as handle:
            subprocess.run(
                ["adb", "exec-out", "run-as", PACKAGE, "cat", source], stdout=handle, check=False
            )


def push_database(path: Path) -> None:
    adb("push", str(path), "/data/local/tmp/seed.db")
    adb("shell", "run-as", PACKAGE, "mkdir", "-p", "databases", check=False)
    adb(
        "shell", "run-as", PACKAGE, "rm", "-f",
        "databases/parking_database",
        "databases/parking_database-wal",
        "databases/parking_database-shm",
        "databases/parking_database.lck",
        check=False,
    )
    adb("shell", "run-as", PACKAGE, "cp", "/data/local/tmp/seed.db", "databases/parking_database")


def push_settings() -> None:
    blob = settings_blob()
    local = TMP / "settings.preferences_pb"
    local.write_bytes(blob)
    for _ in range(3):
        adb("push", str(local), "/data/local/tmp/settings.preferences_pb", check=False)
        # DataStore keeps the file under files/datastore, not at the data dir root.
        adb("shell", "run-as", PACKAGE, "mkdir", "-p", "files/datastore", check=False)
        adb(
            "shell", "run-as", PACKAGE, "cp",
            "/data/local/tmp/settings.preferences_pb",
            "files/datastore/settings.preferences_pb",
            check=False,
        )
        written = subprocess.run(
            ["adb", "exec-out", "run-as", PACKAGE, "cat", "files/datastore/settings.preferences_pb"],
            capture_output=True,
        ).stdout
        if written == blob:
            return
        time.sleep(1.0)
    raise RuntimeError("could not write files/datastore/settings.preferences_pb")


def settings_blob() -> bytes:
    """PreferencesProto with onboarding done and the rationale already shown."""

    def varint(value: int) -> bytes:
        out = bytearray()
        while True:
            byte = value & 0x7F
            value >>= 7
            out.append(byte | (0x80 if value else 0))
            if not value:
                return bytes(out)

    def field(number: int, payload: bytes) -> bytes:
        return varint((number << 3) | 2) + varint(len(payload)) + payload

    def boolean_entry(key: str) -> bytes:
        value = bytes([0x08, 0x01])
        entry = field(1, key.encode()) + field(2, value)
        return field(1, entry)

    return boolean_entry("onboarding_completed") + boolean_entry(
        "background_location_rationale_shown"
    )


def capture_locale(locale: str, template: Path) -> None:
    print(f"[{locale}] preparing")
    prepare(locale)
    reset_system_ui()

    # The onboarding is the only screen captured before the database exists.
    start()
    wait_for(resource_id="onboarding_skip", timeout=40)
    time.sleep(1.0)
    shot(locale, "06-onboarding")
    stop()
    time.sleep(1.5)

    # Seed the city and mark the onboarding as done, so the next launch lands on the map.
    pull_database()
    database = template
    if not database.exists():
        raise RuntimeError(f"missing template database: {database}")
    seeded = TMP / f"{locale}.db"
    subprocess.run(
        [
            sys.executable,
            str(Path(__file__).parent / "seed_db.py"),
            "--locale", locale,
            "--template", str(database),
            "--out", str(seeded),
        ],
        check=True,
    )
    push_database(seeded)
    push_settings()

    print(f"[{locale}] capturing")
    start()
    wait_for(desc=localized(locale, "vehicles_title"), timeout=40)
    # Tiles take a moment; the card is what proves the map is ready.
    wait_for(text=CITY_ZOOM[locale], timeout=40)
    time.sleep(6)
    shot(locale, "01-map")

    # Vehicle sheet.
    tap(desc=localized(locale, "vehicles_title"))
    time.sleep(2.0)
    shot(locale, "05-vehicles")
    adb("shell", "input", "keyevent", "KEYCODE_BACK")
    time.sleep(1.5)

    # History, then the calendar face of the same sheet. The first gesture starts on
    # the grabber the card publishes, so the same code works on a phone and on a tablet.
    drag(wait_for(desc=localized(locale, "history_title")), 0.30)
    time.sleep(2.5)
    # The sheet opens half-height; pull it to the top. Material's own drag handle
    # carries a translated content description, so the gesture is measured from
    # the screen instead of found by name: the sheet's top edge sits at ~55 % of
    # the height in both devices.
    width, height = screen_size()
    adb(
        "shell", "input", "swipe",
        str(width // 2), str(int(height * 0.56)),
        str(width // 2), str(int(height * 0.12)),
        "300",
    )
    time.sleep(2.5)
    shot(locale, "02-history")

    tap(desc=localized(locale, "history_calendar_view"))
    time.sleep(3.5)
    shot(locale, "03-calendar")

    tap(desc=localized(locale, "stats_title"))
    time.sleep(6.0)
    shot(locale, "04-stats")
    adb("shell", "input", "keyevent", "KEYCODE_BACK")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--locales", nargs="+", required=True)
    parser.add_argument("--device", choices=("phone", "tablet"), default="phone")
    parser.add_argument(
        "--template",
        type=Path,
        help="clean database to start from; pulled from the emulator when missing",
    )
    args = parser.parse_args()

    global DEVICE_RAW
    DEVICE_RAW = RAW if args.device == "phone" else RAW_TABLET
    TMP.mkdir(parents=True, exist_ok=True)
    template = args.template or (TMP / "template.db")
    if not template.exists():
        print("Pulling a clean database from the emulator")
        stop()
        start()
        time.sleep(6)
        # Room opens the database lazily; leaving the onboarding forces one query.
        skip = find(dump(), resource_id="onboarding_skip")
        if skip is not None:
            tap(node=skip)
            time.sleep(4)
        stop()
        time.sleep(1.0)
        pull_database()
        subprocess.run(
            ["sqlite3", str(TMP / "pulled"), "PRAGMA wal_checkpoint(TRUNCATE);"], check=False
        )
        (TMP / "template.db").write_bytes((TMP / "pulled").read_bytes())

    for locale in args.locales:
        capture_locale(locale, template)


if __name__ == "__main__":
    main()
