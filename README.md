# 余白 Yohaku

> *Less noise. More intention.*

Yohaku (**余白**) is an offline-first personal expense, budget, and wishlist ledger built with Expo, React Native, SQLite, and Firebase.

---

## Features

- **Daily Ledger & Budgets** — Track expenses, income, and monthly budgets with categorized spending and full ledger history.
- **Overview & Charts** — Visual spending breakdowns using donut, trend line, and vertical bar charts.
- **Wishlist Goals** — Save toward specific goals and track progress alongside your daily spending.
- **Offline-First Multi-Account Storage** — Every profile gets an isolated local SQLite database (`expo-sqlite`) with a sync outbox queue:
  - **Guest Mode:** 100% local on-device ledger with no cloud account required.
  - **Cloud Accounts:** Firebase Authentication (with email verification before saving/syncing and password reset) and Firestore sync across devices.
- **Device Security** — Per-account password/PIN lock stored as a salted SHA-256 hash in `expo-secure-store`, plus optional Face ID / fingerprint unlock (`expo-local-authentication`).
- **Themes & Export** — Light (*washi paper*), Dark (*sumi charcoal*), and System themes, plus CSV export.

---

## Tech Stack

- **Framework:** Expo (`~58.0.25`), Expo Router, React Native, TypeScript
- **State:** Zustand
- **Local Storage & Security:** `expo-sqlite`, `expo-secure-store`, `expo-local-authentication`, `expo-crypto`
- **Backend & Sync:** Firebase Auth & Cloud Firestore
- **UI & Motion:** `react-native-reanimated`, `react-native-svg`, `react-native-keyboard-controller`

---

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` and fill in your Firebase project credentials (and optional Google OAuth client IDs):

   ```bash
   cp .env.example .env.local
   ```

3. **Start the development server**

   ```bash
   npx expo start
   ```

   Or build and run natively:

   ```bash
   npm run android
   npm run ios
   ```

---

## Project Structure

```text
src/
├── app/                 # Expo Router screens & layouts
│   ├── (auth)/          # Onboarding, login, email verification, unlock & account picker
│   ├── (tabs)/          # Home ledger, overview, wishlist, and settings
│   └── modals/          # Add expense, income/budget, sync status, ledger history
├── components/          # Reusable UI primitives and charts
├── constants/           # Theme palettes (light/dark) and typography
├── db/                  # SQLite client, schema, types, and sync outbox
├── hooks/               # Custom React hooks
├── services/            # Auth, Firebase Auth, and Firestore sync services
├── stores/              # Zustand stores (auth, ledger, sync, settings, alerts)
└── utils/               # Haptics and CSV export helpers
```

---

## Checks

```bash
npx tsc --noEmit
npx expo lint
```
