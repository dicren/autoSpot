# Privacy Policy for AutoSpot

**Last updated:** 28 November 2026
**Applies to:** AutoSpot for Android (`com.dicren.autospot`), all versions.
**Also published in Spanish:** <https://autospot.dicren.com/privacidad/> (same text, translated).

## In one paragraph

AutoSpot saves where you parked. It has no accounts, no server and no analytics: your vehicles,
your parking history and the street names live in the app's private storage on your phone, and
nothing is uploaded to us: AutoSpot has no server to upload it to.

## What the app stores on your device

| Stored | Why |
|---|---|
| Vehicles: the name you give them, the Bluetooth address and name of the paired device | To notice when you disconnect from the car |
| Parking spots: coordinates, date and time | That is the parking history |
| Street and town of a spot | So the app shows "Calle Mayor 12, Madrid" instead of numbers |
| Counters: spots per day and per hour | The statistics page, which keeps totals after you delete a spot |
| Your settings: onboarding done, the "allow location all the time" explanation shown | Not to ask again |

All of it sits in the app's private storage, which other apps cannot read. It is included in the
Android backup described below only if you have backups enabled.

## What leaves your device

This is the complete list. Nothing else is transmitted.

1. **The coordinate of a spot, to name it.** To show a street instead of raw coordinates, the app
   sends that one pair of coordinates to the geocoding service of your device, which is Google Play
   services on most Android phones. It happens once per spot, in the background, after the spot is
   already saved; if it fails (no connection, geocoder unavailable) the spot keeps its coordinates
   and the lookup is retried later. No identifier, no history and no other spot is sent.
2. **Map tiles, from Google.** The map is drawn with the Google Maps SDK. As with any map, loading
   it tells Google which area is being displayed and your IP address. Your saved spots are not sent:
   the marker is drawn on the device.
3. **The destination, when you navigate.** Tapping "navigate to my car" hands the coordinates to
   Google Maps through a system intent. From there, Google Maps' own privacy policy applies.
4. **A spot, when you share it.** The share button opens the Android share sheet with a maps link
   you can send. You choose the app and the recipient; AutoSpot sends nothing by itself.
5. **A diagnostic report, only if you send it.** See "Error and crash reports" below.

There is no other network traffic: no login, no sync, no telemetry, no advertising.

## How the app uses what it stores

1. To save the parking spot when you disconnect from the car's Bluetooth, or when you ask.
2. To show the spot on the map with its street and the time since you parked.
3. To open directions back to the car.
4. To build the history, the calendar and the statistics.
5. To find your own position for the "where am I" button, which is not stored.

## Permissions, and what each one is for

| Permission | What it is used for | What happens if you deny it |
|---|---|---|
| Precise location (`ACCESS_FINE_LOCATION`) | Recording the spot and showing the blue dot | No spot can be saved |
| Background location (`ACCESS_BACKGROUND_LOCATION`, "Allow all the time") | Saving the spot when Bluetooth disconnects with the app closed | Automatic saving stops; the manual button still works while the app is open |
| Nearby devices (`BLUETOOTH_CONNECT`) | Reading the paired car and noticing the disconnect | Automatic saving cannot be configured |
| Notifications (`POST_NOTIFICATIONS`) | Telling you a spot was saved, or that saving failed | The app works; the notice is silent |

The app never requests the microphone, the camera, contacts or files, and it never reads the
advertising ID.

## Android backup and device transfer

If you enable Android backup, Android copies the app's database (vehicles, spots, addresses and
counters) and its settings to **your own Google account**, encrypted by the platform. AutoSpot
receives nothing and has no access to that copy. The same applies to a direct phone-to-phone
transfer. You can disable or delete the backup from your Google account settings.

Diagnostic reports are deliberately **not** included in the backup: a report describes one install.

## Error and crash reports

AutoSpot can produce a diagnostic report when something fails, so that bugs can be fixed.
**Reports are never sent automatically and there is no analytics or crash-reporting service behind
them.**

- **What is stored:** when the app crashes, or catches an error it could not recover from, it writes
  a report to its private storage and keeps it until you decide what to do with it.
- **When you are asked:** the next time you open the app, it shows the report and asks whether to
  send it.
- **What it contains:** the error type, message and stack trace, the app and Android versions, the
  device manufacturer and model, the system language, and the last few actions the app performed
  (for example "car Bluetooth disconnected", "save started").
- **What it never contains:** your location, your vehicles, your Bluetooth addresses, your parking
  history or street names, and no identifier of you or your device. Before showing it, the app also
  removes anything in the error text that looks like a coordinate, a Bluetooth address or an email
  address.
- **How it leaves:** only through your own email app, as a message you can read before sending, and
  only if you tap "Send report". You can also copy it or discard it; sending, copying and discarding
  all delete the file.
- **No automatic upload:** the app does not connect to any server of ours to deliver it, and there
  is no third-party crash or analytics SDK in the app.

Separately, Google Play itself collects crash and ANR (application not responding) information from
devices that have opted in to sending usage and diagnostics to Google. That data is handled by
Google under [Google's Privacy Policy](https://policies.google.com/privacy); it is aggregated in the
Play Console and AutoSpot receives no personal data from it.

## Third-party services

### Google Maps (map display and navigation)
- The map, the marker and the "navigate" action use the Google Maps SDK and the Google Maps app.
- Displaying the map tells Google the area on screen and your IP address; tapping navigate sends the
  destination. Your parking history is never sent.
- Subject to [Google's Privacy Policy](https://policies.google.com/privacy).

### Platform geocoding (address lookup)
- The address of a spot comes from the geocoding service of your device, Google Play services on
  most Android phones.
- Each lookup sends only the latitude and longitude of the spot being named, once per spot; the
  returned address stays in your local database.
- Subject to [Google's Privacy Policy](https://policies.google.com/privacy). AutoSpot receives only
  the address.

### Google Play services location
- The location fix comes from `FusedLocationProviderClient`, which is part of Google Play services.
- Subject to [Google's Privacy Policy](https://policies.google.com/privacy).

No other third-party SDK is included: no advertising network, no analytics, no attribution library.

## Data sharing

We do **not**:

- sell or rent your data;
- share it with advertisers or data brokers;
- transmit it to any server of ours, because there is none;
- use it for analytics, profiling or tracking;
- upload error reports without asking.

Because we never receive your data, there is nothing for us to export, correct or delete on your
behalf. Everything is in the app, and the app gives you the controls below.

## Your choices

### See and delete
- See every saved spot in the history and on the map.
- Delete a single spot from the history.
- Clear the whole history of a vehicle ("Clear all"). The all-time counters are kept on purpose;
  deleting the vehicle removes those too.
- Delete a vehicle, which also deletes its spots, counters and Bluetooth settings.
- Uninstall the app to remove everything, including settings.

### Permissions
Every permission can be revoked at any time in Android Settings → Apps → AutoSpot → Permissions.
Revoking location or Bluetooth limits the app as described in the table above; the app tells you
what is missing instead of failing silently.

### Notifications
The ongoing "monitoring" notification and the save/failure notices can be turned off in Android
Settings without affecting the saving itself.

## Play Store data safety declaration

The app runs no server, so there is no data **collected by the developer** to declare. The few
requests that leave the device are made by Google Play services on its behalf: the map tiles the
Maps SDK loads and the address lookup of a single spot. They are listed above, with what each one
carries, so the form and this policy can be filled consistently. Nothing is sold, and no data
broker or advertiser receives anything from this app. There is no account system, so there is no
account-deletion flow to provide.

## Children's privacy

AutoSpot is a driving utility and is not directed at children. We do not knowingly collect
information from children: there is no account, no profile and no server to collect anything.

## Changes to this policy

If a future version changes what the app does with data — for example by adding a sync service —
this document will be updated before that version ships, and the "Last updated" date at the top will
change.

## Contact

Questions about this policy or about the app's data handling:

**Email:** me@dicren.com

---

## Summary

| Data | Collected by us | Stored | Shared | Purpose |
|---|---|---|---|---|
| Precise location | No | On your device; your own Android backup if enabled | Only the coordinate of the spot being named, to the platform geocoder; the destination, to Google Maps; a spot, if you share it | Save the parking spot and name its street |
| Bluetooth device name and address | No | On your device; your own Android backup if enabled | No | Detect the car disconnect |
| Street names | No | On your device; your own Android backup if enabled | No | Show an address instead of coordinates |
| Error reports | No | On your device until you send or discard it; never in the backup | Only by email, if you choose to send it | Fix bugs |
| Advertising ID, analytics, contacts, files | No | — | — | — |

**AutoSpot respects your privacy. Your data stays on your device and in your own account's backup,
never on a server of ours.**
