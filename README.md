# Cyber Fence MVP (Protected Household Access)

Cyber Fence is a premium Expo React Native app for home Wi-Fi visibility, diagnostics, and household access control.

This version adds a protected-network claiming system:
- First household user can claim the current network
- Claimed networks cannot be claimed again
- One admin + up to 3 members (`maxUsers = 4`)
- Non-authorized users on a claimed network are limited to Basic Mode
- Admin can approve requests and share invite codes

## Stack

- Expo + React Native + TypeScript
- Expo Router (tabs + stack)
- Zustand + AsyncStorage persistence
- Expo Network (`expo-network`) for connection detection
- Node.js scanner service (Express)
- Motion: `react-native-reanimated`, `react-native-gesture-handler`, `expo-haptics`

## Motion System (Refinement Pass)

Cyber Fence now uses a shared motion layer designed to feel subtle, premium, and responsive:

- Screen transitions: focus-based fade + rise transitions across tab/screen navigation.
- Card/list entrances: staggered fade + rise for devices/history/recommendations and key dashboard sections.
- Press interactions: shared `InteractivePressable` adds subtle press scale/opacity + haptic tap feedback.
- Scan flow: upgraded radar sweep, pulsing rings, staged scan messaging, and smoother progress pacing.
- Health score: animated score count-up + animated circular ring.
- Device list: animated loading and soft highlight treatment for `new` devices.
- Pull-to-refresh: custom animated refresh pulse indicator on Home/Devices.
- Speed test: animated progress fill, running activity bars, and smoothly counting metrics.
- Modal polish: device action sheet now opens/closes with slide + fade.

Implementation helpers live under:
- `src/motion/tokens.ts`
- `src/components/motion/*`

## Quick Start

```bash
cd /Users/error6ixx/Cyber\ Fence/cyber-fence
npm install
npm install --prefix scanner-service
```

Run both app + scanner (recommended, automatic):

```bash
npm run start
```

`npm run start` now:
- starts `scanner-service`
- waits for scanner health before launching Expo
- auto-detects your LAN IP and injects `EXPO_PUBLIC_SCANNER_URL`
- enables scanner-backed speed testing (`POST /speed-test`)

Or separate terminals:

```bash
npm run scanner
npm run start:expo
```

Note: `npx expo start` launches only Expo. It does not auto-start local scanner-service.

## Protected Network Flow

1. Create account in-app (local MVP account record).
2. App detects current network fingerprint (best effort).
3. If unclaimed: user can protect/claim network and becomes admin.
4. If already claimed by another household: user gets limited access options:
   - Continue in Basic Mode
   - Request Access
   - Enter Invite Code
5. Admin can manage members and pending requests in Household Management.

## Live Scan Troubleshooting

Cyber Fence now defaults to **live-only scanning** (simulated fallback disabled by default).

If scans fail:

1. Start scanner service:
```bash
npm run scanner
```
2. Confirm your phone and computer are on the same Wi-Fi.
3. Use `npm run start` for automatic scanner URL setup.
4. Optional: in app `Settings`, tap `Test Scanner Connection`.

If you intentionally want demo data fallback, you can re-enable simulated fallback from `Settings > Scan mode`.

## Access Levels

### Full Access (`admin` or `member`)
- Scan
- Full device inventory
- Diagnostics
- History
- Device details

### Basic Access (non-authorized user on claimed network)
- Current network + protection label
- Speed test
- Limited health summary
- No full scan/device/admin routes

## Data Model (MVP Local Persistence)

- `User`
  - `id`, `firstName`, `lastName`, `email`, `phone`, `createdAt`
- `ProtectedNetwork`
  - `id`, `networkName`, `fingerprintHash`, `ssid`, `bssid`, `gatewayIp`, `subnet`
  - `adminUserId`, `maxUsers`, `createdAt`, `protectionStatus`
- `NetworkMembership`
  - `id`, `networkId`, `userId`, `role`, `invitedAt`, `joinedAt`, `status`
- `AccessRequest`
  - `id`, `networkId`, `requesterUserId`, `status`, `createdAt`
- `NetworkInviteCode`
  - `id`, `networkId`, `code`, `status`, `createdAt`, `expiresAt`

## Network Fingerprinting

Cyber Fence does **not** rely on SSID alone.

Fingerprint inputs (when available):
- network name / SSID
- BSSID
- gateway IP
- subnet
- connection type
- local network prefix fallback

If some values are unavailable, the app degrades gracefully and still builds a best-effort fingerprint.

## Security / Privacy Notes

- Wi-Fi password entry is optional UX only.
- Wi-Fi passwords are **not** persisted.
- This MVP does not claim OS-level router ownership enforcement.
- This is app-level protected household management and access gating.

## What Is Real vs Simulated

### Real
- Network ownership records, membership, request queue, invite codes
- Route/tab feature gating for basic vs full access
- User limit enforcement (`maxUsers = 4`)
- Deterministic fingerprint generation

### Simulated / Limited
- Router-level hard enforcement or true anti-hacking controls
- Full native SSID/BSSID retrieval on every platform/device
- Auth backend (current implementation is local persisted MVP architecture)

## Scanner Service API

Base URL: `http://<your-laptop-ip>:4111`

- `GET /health`
- `POST /scan`
- `POST /speed-test`

## Platform Notes / Limitations

- Expo Go cannot reliably perform full native LAN scanning; local scanner service is used.
- Some network identity fields may be unavailable due to platform/permission limits.
- If identification is partial, app shows a clean fallback message and still allows guided flow.
- Admin ownership transfer is prepared but not fully implemented in this MVP.

## Useful Commands

```bash
# typecheck
npx tsc --noEmit

# scanner only
npm run scanner

# app only
npm run start:expo

# app + scanner
npm run start
```
