# Rkez

![Rkez banner](assets/image.png)

Rkez is a mobile wrapper for Instagram designed to make the home feed less distracting. It loads Instagram in an embedded WebView, hides Reels and Explore links, and redirects those pages to the Instagram inbox. When Instagram’s home feed is loaded and no login or dialog flow is active, a touch-blocking overlay covers its posts. Users can choose a photo from the device’s photo library for the overlay; the photo is saved in the app’s document directory and restored when the app opens again.

The overlay’s controls are labeled “Khtar tswira” (choose a photo) and “Beddel tswira” (change photo).

## Tech stack

- Expo SDK 58, React Native 0.88.1, and React 19.3.0
- TypeScript 6 with strict type checking
- `react-native-webview` for embedded Instagram browsing
- `expo-image-picker` and `expo-file-system` for choosing and saving the cover photo
- `react-native-safe-area-context` for safe area layout; `expo-status-bar` is configured as a plugin
- ESLint 9 with `eslint-config-expo` for linting
- npm, with dependency versions locked in `package-lock.json`
- EAS Build configuration for an internal Android preview APK

## Project structure

```text
.
├── App.tsx                 # WebView, feed filtering, and photo-cover behavior
├── index.ts                # Registers App as the Expo root component
├── app.json                # Expo app identity and platform settings
├── eas.json                # EAS preview build profile
├── package.json            # Dependencies and npm scripts
├── package-lock.json       # Locked npm dependency tree
├── tsconfig.json           # Expo TypeScript config with strict mode
├── assets/
│   ├── rkez-icon.png       # App icon configured in app.json
│   ├── android-icon-*.png  # Android adaptive icon assets
│   ├── favicon.png         # Web favicon
│   ├── rkez-cover.png      # Rkez “wa9tek ghali” brand artwork
│   ├── image.png           # README banner image
│   ├── icon.png            # Additional bundled icon asset
│   └── splash-icon.png     # Additional bundled splash artwork
├── AGENTS.md               # Repository-specific development instructions
├── CLAUDE.md               # Points to AGENTS.md
└── LICENSE                 # MIT License
```

There is no `src/` directory; the app entry files are at the repository root.

## Getting started

### Prerequisites

- Node.js and npm
- A device or simulator for the platform you want to run
- An Expo account and EAS CLI for cloud builds

The Expo CLI is provided by the local `expo` package and invoked by the npm scripts, so it does not need a separate global installation.

### Install dependencies

```sh
npm ci
```

### Run locally

These are the scripts defined in `package.json`:

```sh
npm run start    # Start the Expo development server
npm run android  # Start Expo and open the Android target
npm run ios      # Start Expo and open the iOS target
npm run web      # Start Expo's web target
```

## Building

`eas.json` defines one build profile:

| Profile | Distribution | Platform settings |
| --- | --- | --- |
| `preview` | Internal | Android build type: APK |

There are no `development` or `production` profiles in this repository. Build the configured Android preview with:

```sh
npx eas-cli@latest build --profile preview --platform android
```

The Expo configuration names the app `Rkez` (`rkez` slug), sets portrait orientation, enables iPad support, and uses `com.ezzkaneki.rkez` as the Android package ID. An EAS project ID is configured in `app.json`.

## License

MIT. See [LICENSE](LICENSE).
