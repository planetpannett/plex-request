# Plex Request

<p align="center"><img src="assets/images/logo_stacked.png" alt="Plex Request logo" width="200"></p>

A modified build of the [Seerr mobile app](https://github.com/seerr-team/mobile-app) for Android, renamed Plex Request, with a Plex-themed charcoal-and-gold redesign. The Plex Request changes were built by Claude.

## What Plex Request adds

- **Phone notifications straight from your Seerr server** – new requests, and your own requests being approved or declined. Checked in the background by native Android code, even when the app is closed. No ntfy, Pushover or other service needed.
- **Approve with the download location** – Approve always opens the server, quality and folder screen first.
- **Home counters** – Need approval, Downloading and Ready to watch, each opening a filtered Requests list.
- **Labelled bottom bar** with a badge for requests waiting for approval, and filter chips with counts on Requests.
- **Recent servers**, a "Can't reach your server" screen with Try again / Log out, and password-manager autofill on login.
- **Check for updates** in Settings › About & updates, reading the releases of this repository.

## Install and update

Download the latest APK from [Releases](https://github.com/planetpannett/plex-request/releases) and open it on your phone. Once installed, the app checks for new versions once a day (Settings › About & updates).

To build it yourself on Windows, double-click `build-apk.bat`. GitHub Actions also builds the APK on every push; tagging a version (`v0.12.0`) publishes a release with the APK attached.

Based on Seerr mobile 0.12.0. The original project's README follows below.

---

<p align="center">
<img src="./assets/images/logo_full.svg" alt="Seerr" style="margin: 20px 0;">
</p>

## Original README: Seerr Mobile App

**Seerr** is a free and open source software application for managing requests for your media library. It integrates with the media server of your choice: [Jellyfin](https://jellyfin.org), [Plex](https://plex.tv), and [Emby](https://emby.media/). In addition, it integrates with your existing services, such as **[Sonarr](https://sonarr.tv/)**, **[Radarr](https://radarr.video/)**.

This project contains the source code of the Seerr mobile app. This app is built using React Native and Expo, and is mostly a port of the original Seerr web app to create a more user-friendly experience on mobile and TV devices.

<p align="center">
  <a href="https://play.google.com/store/apps/details?id=dev.seerr.mobileapp">
    <img src="https://play.google.com/intl/en_us/badges/images/generic/en_badge_web_generic.png" alt="Get it on Google Play" height="80">
  </a>
  <a href="https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/seerr-team/mobile-app">
    <img src="https://github.com/ImranR98/Obtainium/blob/main/assets/graphics/badge_obtainium.png?raw=true" alt="Get it on Obtainium" height="80">
  </a>
  <a href="https://github.com/seerr-team/mobile-app/releases">
    <img src="https://i.postimg.cc/kXfbyWjL/get-it-on-github.png" alt="Get it on GitHub" height="80">
  </a>
</p>

## Preview

<table>
  <tr>
    <th width="33%">Select Server</th>
    <th width="33%">Login</th>
    <th width="33%">Homepage</th>
  </tr>
  <tr>
    <td><img src="./screenshots/server-url.png" alt="Select Server"></td>
    <td><img src="./screenshots/login.png" alt="Login"></td>
    <td><img src="./screenshots/homepage.png" alt="Homepage"></td>
  </tr>
</table>
<table>
  <tr>
    <th width="33%">Movie Details</th>
    <th width="33%">Search</th>
    <th width="33%">Request Modal</th>
  </tr>
  <tr>
    <td><img src="./screenshots/movie-details.png" alt="Movie Details"></td>
    <td><img src="./screenshots/search.png" alt="Search"></td>
    <td><img src="./screenshots/request-modal.png" alt="Request Modal"></td>
  </tr>
</table>

### Also available for iOS and TV devices!

<table>
  <tr>
    <th width="25%">Seerr for iOS</th>
    <th width="75%">Seerr for TV</th>
  </tr>
  <tr>
    <td><img src="./screenshots/ios.png" alt="iOS app"></td>
    <td><img src="./screenshots/android-tv.png" alt="TV app"></td>
  </tr>
</table>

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
