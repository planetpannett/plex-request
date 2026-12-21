# Plex Request

<p align="center"><img src="assets/images/logo_stacked.png" alt="Plex Request logo" width="200"></p>

A modified build of the [Seerr mobile app](https://github.com/seerr-team/mobile-app) for Android, renamed Plex Request, with a Plex-themed charcoal-and-gold redesign. The Plex Request changes were built by Claude.

## What Plex Request adds

- **Phone notifications straight from your Seerr server** – new requests, and your own requests being approved or declined. Checked in the background by native Android code, even when the app is closed. No ntfy, Pushover or other service needed.
- **Approve with the download location** – Approve always opens the server, quality and folder screen first.
- **Home counters** – Need approval, Downloading and Ready to watch, each opening a filtered Requests list.
- **Labelled bottom bar** with a badge for requests waiting for approval, and filter chips with counts on Requests.
- **Remembers your servers** – every server you've connected to is listed under Recent on the server screen, so switching back is one tap (remove any you don't want).
- **Doesn't drop your connection** – if your server can't be reached (no Wi-Fi, VPN off, server restarting), the app keeps your server and login instead of logging you out. A "Can't reach your server" screen explains what to check, with **Try again** to reconnect and pick up where you left off.
- **Log out only when you mean it** – Log out on that screen asks you to confirm first.
- **Password-manager autofill** on the login screen.
- **Check for updates** in Settings › About & updates, reading the releases of this repository.

## Install and update

Download the latest APK from [Releases](https://github.com/planetpannett/plex-request/releases) and open it on your phone. Once installed, the app checks for new versions once a day (Settings › About & updates).

To build it yourself on Windows, double-click `build-apk.bat`. GitHub Actions also builds the APK on every push; tagging a version (`v0.12.0`) publishes a release with the APK attached.

## Preview

Design previews of the Plex Request screens, focused on what's new.

<table>
  <tr>
    <th width="25%">Home</th>
    <th width="25%">Approve or decline</th>
    <th width="25%">Choose where it downloads</th>
    <th width="25%">Request filters</th>
  </tr>
  <tr>
    <td><img src="./screenshots/01-home.png" alt="Home"></td>
    <td><img src="./screenshots/02-requests.png" alt="Approve or decline"></td>
    <td><img src="./screenshots/03-approve-location.png" alt="Choose where it downloads"></td>
    <td><img src="./screenshots/04-request-filters.png" alt="Request filters"></td>
  </tr>
</table>
<table>
  <tr>
    <th width="33%">Check for updates</th>
    <th width="33%">Movie & TV filters</th>
    <th width="33%">Report an issue</th>
  </tr>
  <tr>
    <td><img src="./screenshots/05-check-for-updates.png" alt="Check for updates"></td>
    <td><img src="./screenshots/06-discover-filters.png" alt="Movie & TV filters"></td>
    <td><img src="./screenshots/07-report-issue.png" alt="Report an issue"></td>
  </tr>
</table>

### Stays connected

<table>
  <tr>
    <th width="33%">Remembers your servers</th>
    <th width="33%">Can't reach your server – Try again</th>
    <th width="33%">Log out asks first</th>
  </tr>
  <tr>
    <td><img src="./screenshots/08-recent-servers.png" alt="Remembers your servers"></td>
    <td><img src="./screenshots/09-cant-reach-server.png" alt="Can't reach your server – Try again"></td>
    <td><img src="./screenshots/10-log-out-confirm.png" alt="Log out asks first"></td>
  </tr>
</table>

One Android build covers phones and Android TV.

Based on Seerr mobile 0.12.0. The original project's README follows below.

---

## Original README: Seerr Mobile App

**Seerr** is a free and open source software application for managing requests for your media library. It integrates with the media server of your choice: [Jellyfin](https://jellyfin.org), [Plex](https://plex.tv), and [Emby](https://emby.media/). In addition, it integrates with your existing services, such as **[Sonarr](https://sonarr.tv/)**, **[Radarr](https://radarr.video/)**.

This project contains the source code of the Seerr mobile app. This app is built using React Native and Expo, and is mostly a port of the original Seerr web app to create a more user-friendly experience on mobile and TV devices.

## Contributing

1. Install dependencies

   ```bash
   npm install
   ```

2. Prebuild the project

   ```bash
   # For Android phones and Android TV (single universal build)
   npm run prebuild:android
   # For iPhone and iPad
   npm run prebuild:ios
   # For Apple TV
   npm run prebuild:ios:tv
   ```

3. Start the development server

   ```bash
   # For Android phones and Android TV
   npm run android
   # For iPhone and iPad
   npm run ios
   # For Apple TV
   npm run ios:tv
   ```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
