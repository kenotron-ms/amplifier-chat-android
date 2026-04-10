# Amplifier Chat Android

Native Android chat app for [Amplifier](https://github.com/microsoft/amplifier) AI sessions.

Connects to an [amplifier-distro](https://github.com/ramparte/amplifier-distro) server and lets you chat with Amplifier directly from your phone.

## Setup

```bash
npm install
npx expo run:android   # requires Android SDK + connected device/emulator
```

## Configuration

Default server: `http://10.0.0.39:8400` (update to your Mac Mini's IP)

Tap ⚙ in the app to change the server URL.

## Server setup (Mac Mini)

See the amplifier-distro README for server setup. The server should be running on port 8400 on a machine reachable from your phone.

## Development notes

- React Native 0.83.4 + Expo SDK 55
- Single-file app (`App.tsx`) — no complex routing
- `metro.config.js` contains a build fix for `VirtualViewExperimentalNativeComponent` (codegen issue in RN 0.83.x)
