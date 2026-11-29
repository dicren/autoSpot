#!/usr/bin/env python3
"""Build a seeded AutoSpot database for the Play Store screenshots.

The app is never modified: the script takes a database the app itself created
(`--template`), replaces its rows with plausible data for one city and writes a
consolidated copy that can be pushed back into the emulator.

    python3 store/screenshots/tools/seed_db.py --locale en-US --template /tmp/template.db --out /tmp/en-US.db

Every visit carries a street and a locality in the locale's language, so the
map card and the history look native in each screenshot.
"""
from __future__ import annotations

import argparse
import shutil
import sqlite3
import tempfile
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from cities import CITIES

# (place index, vehicle index, days ago, hour, minute). The newest visit is
# overridden to "42 minutes ago" so the card reads as just parked.
VISITS = [
    (0, 0, 0, 18, 20),
    (1, 0, 1, 9, 10),
    (0, 0, 2, 19, 5),
    (2, 0, 4, 13, 45),
    (3, 1, 5, 8, 55),
    (0, 0, 8, 17, 30),
    (1, 0, 9, 12, 15),
    (4, 1, 11, 20, 10),
    (0, 0, 14, 10, 5),
    (2, 0, 16, 16, 40),
    (5, 1, 19, 7, 50),
    (0, 0, 22, 18, 55),
    (1, 0, 25, 11, 30),
    (3, 0, 28, 14, 20),
    (4, 1, 31, 9, 35),
    (0, 0, 34, 19, 15),
    (2, 0, 37, 8, 10),
    (1, 1, 40, 17, 55),
]

# Coordinates get a small deterministic jitter so two visits to the same place
# are not the same point, without leaving the street.
JITTER = [
    (0.00000, 0.00000),
    (0.00012, -0.00018),
    (-0.00009, 0.00014),
    (0.00021, 0.00007),
    (-0.00016, -0.00011),
    (0.00005, 0.00022),
]


def to_millis(moment: datetime) -> int:
    return int(moment.timestamp() * 1000)


def newest_visit(now: datetime) -> datetime:
    """When the car was last parked.

    The card should read "just parked", but a Play screenshot taken at four in the
    morning in New York cannot show a 4 a.m. spot without looking wrong, so the
    newest visit only follows the clock during the day and otherwise falls back to
    the most recent evening.
    """
    candidate = now - timedelta(minutes=42)
    if 8 <= candidate.hour <= 22:
        return candidate.replace(second=0, microsecond=0)

    story = now.replace(hour=18, minute=20, second=0, microsecond=0)
    while story > now - timedelta(hours=1):
        story -= timedelta(days=1)
    return story


def seed(template: Path, out: Path, locale: str, now: datetime) -> None:
    city = CITIES[locale]
    tz = ZoneInfo(city["timezone"])

    workdir = Path(tempfile.mkdtemp(prefix="autospot-seed-"))
    copy = workdir / "db"
    shutil.copyfile(template, copy)

    connection = sqlite3.connect(copy)
    try:
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("DELETE FROM parking_locations")
        connection.execute("DELETE FROM parking_day_counts")
        connection.execute("DELETE FROM parking_slot_counts")
        connection.execute("DELETE FROM vehicles")

        vehicles = city["vehicles"]
        for index, (name, bluetooth_name, bluetooth) in enumerate(vehicles, start=1):
            connection.execute(
                "INSERT INTO vehicles (id, name, bluetoothAddress, bluetoothName, isActive) "
                "VALUES (?, ?, ?, ?, ?)",
                (index, name, bluetooth, bluetooth_name, 1 if index == 1 else 0),
            )

        newest = newest_visit(now.astimezone(tz))
        day_counts: dict[tuple[int, int], int] = {}
        slot_counts: dict[tuple[int, int, int], int] = {}

        for index, (place_index, vehicle_index, days_ago, hour, minute) in enumerate(VISITS, start=1):
            if index == 1:
                moment = newest
            elif index == 2:
                # The second visit is the day before the newest one, so the history opens with
                # "just now" on top and a plausible evening below it.
                moment = (newest.astimezone(tz) - timedelta(days=1)).replace(
                    hour=hour, minute=minute, second=0, microsecond=0
                )
            else:
                moment = now - timedelta(days=days_ago)
                moment = moment.replace(hour=hour, minute=minute, second=0, microsecond=0)
            local = moment.astimezone(tz)

            place = city["places"][place_index]
            jitter = JITTER[(index - 1) % len(JITTER)]
            latitude = place["lat"] + jitter[0]
            longitude = place["lon"] + jitter[1]

            connection.execute(
                "INSERT INTO parking_locations "
                "(id, vehicleId, latitude, longitude, timestamp, street, locality, addressResolved) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, 1)",
                (
                    index,
                    vehicle_index + 1,
                    latitude,
                    longitude,
                    to_millis(moment),
                    place["street"],
                    place["locality"],
                ),
            )

            epoch_day = (local.date() - date(1970, 1, 1)).days
            weekday = local.isoweekday()
            hour_key = local.hour

            key = (vehicle_index + 1, epoch_day)
            day_counts[key] = day_counts.get(key, 0) + 1
            slot_key = (vehicle_index + 1, weekday, hour_key)
            slot_counts[slot_key] = slot_counts.get(slot_key, 0) + 1

        connection.executemany(
            "INSERT INTO parking_day_counts (vehicleId, epochDay, count) VALUES (?, ?, ?)",
            [(vehicle, day, count) for (vehicle, day), count in day_counts.items()],
        )
        connection.executemany(
            "INSERT INTO parking_slot_counts (vehicleId, weekday, hour, count) VALUES (?, ?, ?, ?)",
            [(vehicle, weekday, hour, count) for (vehicle, weekday, hour), count in slot_counts.items()],
        )
        connection.commit()
        connection.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    finally:
        connection.close()

    out.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(copy, out)
    shutil.rmtree(workdir, ignore_errors=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--locale", required=True, choices=sorted(CITIES))
    parser.add_argument("--template", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--now", help="ISO instant; defaults to the current time")
    args = parser.parse_args()

    now = datetime.fromisoformat(args.now) if args.now else datetime.now(ZoneInfo(CITIES[args.locale]["timezone"]))
    seed(args.template, args.out, args.locale, now)


if __name__ == "__main__":
    main()
