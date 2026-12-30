<p align="center">
  <img src="docs/banner.svg" alt="Securo Local" width="100%">
</p>

<p align="center">
  <a href="https://github.com/DelPozoAmoAndres/securo-local/releases"><img alt="Android 8+" src="https://img.shields.io/badge/Android-8.0%2B-3ddc84?style=for-the-badge&logo=android&logoColor=white"></a>
  <img alt="Version" src="https://img.shields.io/badge/version-1.7.7-6c4df6?style=for-the-badge">
  <img alt="Local-first" src="https://img.shields.io/badge/local--first-no%20server-080808?style=for-the-badge">
  <img alt="License" src="https://img.shields.io/badge/license-AGPL--3.0-blue?style=for-the-badge">
</p>

<p align="center">
  <b>An all-in-one personal finance app for Android.</b><br>
  The backend lives inside the APK, your data is encrypted on your phone, and you can connect your European bank accounts through Open Banking (PSD2) whenever you want.
</p>

<p align="center">
  <a href="#-what-it-does"><b>What it does</b></a> ·
  <a href="#-installation"><b>Installation</b></a> ·
  <a href="#-connect-banks-enable-banking"><b>Banks</b></a> ·
  <a href="#-security"><b>Security</b></a> ·
  <a href="#-build"><b>Build</b></a>
</p>

<p align="center">
  <img src="docs/screenshots/preview.png" alt="Securo Local preview" width="100%">
</p>

## 📸 Screenshots

<p align="center">
  <a href="docs/screenshots/home-light.png"><img src="docs/screenshots/home-light.png" width="23%" alt="Home light"></a>
  <a href="docs/screenshots/home-dark.png"><img src="docs/screenshots/home-dark.png" width="23%" alt="Home dark"></a>
  <a href="docs/screenshots/movimientos-light.png"><img src="docs/screenshots/movimientos-light.png" width="23%" alt="Transactions"></a>
  <a href="docs/screenshots/inversiones-light.png"><img src="docs/screenshots/inversiones-light.png" width="23%" alt="Investments"></a>
</p>

---

## ✨ What it does

### 🔐 Privacy first
- **No server, no accounts, no cloud.** Everything runs on your phone.
- Vault encrypted with **AES-256-GCM** and a key derived from your PIN using **PBKDF2-SHA256** (250,000 iterations).
- 6-digit PIN, redesigned light/dark unlock screen, auto-lock after 2 minutes in the background and a lock button always available in the header.
- Optional **biometric unlock** (fingerprint/face, Android 9+) backed by an Android Keystore key that requires biometric confirmation; the PIN remains the fallback.
- No ads, no analytics, no telemetry.
- **Encrypted backups** (`.securobak`) and CSV export.

### 💸 Everyday finance
- Checking, savings, credit card, cash and investment accounts.
- Expenses, income and **transfers** between accounts, with linked transfer groups.
- Editable categories with line icons, automatic categorisation rules and recurring transactions.
- Monthly budgets per category with warning thresholds and spending by category on Home.
- Savings goals with contribution history and monthly contribution estimates.
- Import **CSV, OFX and QFX** files (duplicates skipped).

### 🏦 European banks (Enable Banking)
- Read-only **PSD2 sync** with Spanish and European banks.
- Authorisation in your bank's browser; consent respects each bank's real limit (90–180 days).
- Imports accounts, balances and transactions, deduplicates and categorises them.
- Honours each bank's maximum consent validity (e.g. 90 days for Trade Republic).
- Extracts the **Bizum sender** from the counterparty data or the concept text.
- Automatic detection of internal transfers and expandable **linked transfer groups**.
- Bank sync status, errors and toasts translated in Spanish and English.

### 📈 Trade Republic & investments
- **Direct, unofficial Trade Republic connector** (read-only): phone + PIN + confirmation in the Trade Republic app, ~24 h session, credentials and cookies encrypted on-device.
- Reads the cash account and transactions with their real titles/subtitles. Sync is incremental: only new movements are downloaded after the first full sync.
- **Investments tabs**: **Positions** and **Movements** are separated under the portfolio summary. Positions show market value, return, portfolio weight and an expandable detail with ISIN, type, quantity, average buy-in and current price.
- **Monthly result**: invested, sold, result, realised gain/loss, dividends and interest, portfolio change, official Trade Republic 1M performance and pending sell orders. Month navigation and filters (all / interest / purchases / sales) for investment transactions.
- Automatic Trade Republic rules for purchases, sales, interest and dividends (including limit/stop orders, savings plans and Saveback); investment categories are excluded from regular monthly income/expense, budgets and daily budget.
- Home counts Trade Republic as another connection and its **Sync** button syncs Trade Republic together with Enable Banking banks.
- Use your own Trade Republic account at your own risk; Trade Republic has no official API and may change it at any time. Authenticator-code accounts are not supported.

### 🌾 Buckwheat-style daily budget
- Set a total budget for a period (a month, a trip, a few days).
- Automatically recalculates **how much you can spend today** live: remaining budget ÷ days left (including today).
- Daily band on Home, daily limit widget, and analytics by day, average, highest day and categories.

### 🎨 Interface and customisation
- Minimal, card-free design: flat surfaces, hairline separators, black line icons and a single **purple primary colour** so it never blends with green income or red expense amounts.
- **Light, dark and automatic theme** following the system, with the status bar icons and navigation bar adapted to the active theme.
- Focus/blur pattern for groups, goals, bank blocks and positions; short bottom sheets for small forms and confirmations, and full-screen pages for longer forms.
- **Spanish and English UI** (i18n), including Settings, widgets, toasts and sync progress.

### 🧮 Calculators and widgets
- **Mortgage calculator**: monthly payment, interest, deposit, purchase costs and upfront cash.
- **Savings calculator**: time to goal, compound interest and required monthly contribution.
- **Two home-screen widgets**: 1×1 **Cash** quick expense and 2×1 **Available today** daily budget, both with the current light/dark minimal style. Tapping either opens the new expense form with the cash account preselected.
- Screenshots allowed with a toast notification (native detection on Android 14+).

### 🧾 Refunds and transfers, done right

- A **€14 Bizum for Food** can be assigned to the *Food* category: it reduces that category's spending, the monthly expense total and the budget. It is shown as a **Refund**.
- **Internal transfers**: when a sync returns an expense and an income of the same amount in different accounts with a similar concept, they are merged into a single **Transfer** entry without `+`/`−`.
- **Transfer groups**: when creating or editing a movement and choosing *Transfer → Multiple linked*, you can group 2 or more movements (e.g. an €80 incoming Bizum, a transfer between your accounts and a €79.99 purchase). They appear as one expandable entry and each account keeps its real balance.

---

## 📱 Installation

1. Download the latest APK from **[Releases](https://github.com/DelPozoAmoAndres/securo-local/releases)** or build it yourself (see [Build](#-build)).
2. On Android, allow installing apps from unknown sources for your browser/file manager.
3. Open the APK and install it. Requires **Android 8.0 or newer**.
4. On first launch, create your **6-digit PIN**. It cannot be recovered: if you forget it you will need a backup.

> The app is signed with its own key. Future updates must be signed with the same key to install over the existing app (the `build.sh` generates one if none exists).

---

## 🏦 Connect banks (Enable Banking)

Bank sync is **optional** and uses your own [Enable Banking](https://enablebanking.com) application (free for personal use in restricted mode). No shared credentials and no intermediary servers.

1. Create an account at [enablebanking.com](https://enablebanking.com/sign-in/) and register an application in **Production** mode.
2. Set the allowed redirect URL to exactly:

   ```text
   https://localhost:8443/callback
   ```

3. Download the **`.pem`** private key file (it is shown only once) and copy the **Application ID**.
4. In restricted mode, link your accounts from the Enable Banking control panel.
5. In the app: **Settings → Banks & connections → Add** next to Enable Banking, open the Enable Banking row and paste the Application ID and `.pem` contents, then press **Test connection**.
6. **Add** next to Enable Banking → search a bank (country and history) → select your bank → authorise in the browser.
7. When the bank redirects to `https://localhost:8443/callback`, the app starts a local TLS server **only for the authorisation** on `127.0.0.1:8443`. Accept the certificate warning («Advanced → Proceed») or paste the callback URL manually into the app.

### Sync notes

- First sync: requests the longest available history (up to 2 years); if the bank rejects it, retries with 90 days.
- Later syncs: from 7 days before the last sync up to today.
- Pending/cancelled entries are not imported; transactions are deduplicated by reference, amount, dates and concept.
- Each account balance is taken from the bank and the opening balance is adjusted so calculations match.
- Some banks require PSU headers (`Psu-Ip-Address`, `Psu-User-Agent`); when needed, the app looks up your public IP at `api.ipify.org` only at that moment.
- **Trade Republic**: its PSD2 API through Enable Banking returns only date, amount and direction — no concept or merchant. That is why its entries show up as «Movimiento bancario»; you can rename them manually in the app. This is not an app bug.
- Only outbound connections to `api.enablebanking.com` (and `api.ipify.org` when the bank requires it). No permanent inbound server.

---

## 🔐 Security

| Measure | Detail |
| --- | --- |
| Encryption at rest | AES-256-GCM; key derived from the PIN with PBKDF2-SHA256 (250,000 iterations) |
| Storage | WebView `localStorage`, inside the app's private directory |
| Locking | 6-digit PIN + auto-lock after 2 minutes in the background |
| Android backups | Disabled (`allowBackup=false`, empty extraction rules) |
| Network | Cleartext traffic disabled (`usesCleartextTraffic=false`); HTTPS only to allowlisted hosts |
| Content | Everything is served from the APK assets; no CDNs or remote resources |
| Screenshots | Allowed; toast when a screenshot is taken (native detection on Android 14+) |
| Permissions | `INTERNET`, `DETECT_SCREEN_CAPTURE` |

**Honest limits:** this is not a security audit. A rooted phone, malware with accessibility access or someone who knows your PIN can access the app while it is unlocked. With bank sync enabled, Enable Banking and your bank see the sync requests, as with any Open Banking service. If you forget your PIN, the vault cannot be recovered without a backup.

---

## 🛠️ Build

Requirements: JDK 17, Android SDK with `platforms;android-35` and `build-tools;35.0.0`, `openssl`, `keytool`, `aapt2`, `d8`, `apksigner`, `zipalign`. The `build.sh` defaults to `/opt/jdk` and `/opt/android-sdk` (override with `JAVA_HOME` and `ANDROID_SDK`).

```bash
git clone https://github.com/DelPozoAmoAndres/securo-local.git
cd securo-local
./build.sh
# produces the signed dist/SecuroLocal.apk
```

The script automatically generates the following if missing:

- `assets/callback.p12`: self-signed certificate for the local HTTPS callback.
- `keystore/release.p12`: local signing key (default password `securolocal2026`, configurable with `KEYSTORE_PASS`).

> When building on an ARM64 phone, Android's `aapt2` and `zipalign` are x86_64 binaries; they are executed through `qemu-x86_64-static -L /usr/x86_64-linux-gnu`. `build.sh` already does this.

---

## 📂 Project structure

```text
securo-local/
├── AndroidManifest.xml
├── build.sh                         # compiles resources, Java, dex, aligns and signs the APK
├── docs/
│   ├── banner.svg                   # README banner
│   ├── logo.svg                     # Securo Local logo
│   └── screenshots/                 # README screenshots (light/dark)
├── java/com/securolocal/app/
│   ├── MainActivity.java            # isolated WebView, native bridge, local HTTPS callback, screenshots
│   ├── CashWidgetProvider.java      # 1×1 cash expense widget
│   ├── DailyWidgetProvider.java     # 2×1 available-today widget
│   ├── WidgetTheme.java             # shared widget light/dark palette
│   ├── ScreenCaptureHelper.java     # system screenshot detection (Android 14+)
│   └── App.java
├── assets/
│   ├── index.html
│   ├── styles.css
│   ├── core.js                      # crypto, state, finance, CSV/OFX, Enable Banking, Buckwheat, calculators
│   └── app.js                       # UI
└── res/                             # theme, icons, widget layout, network config
```

---

## ⚖️ License and disclaimer

Released under the **GNU AGPL-3.0**. See [LICENSE](LICENSE).

Independent project inspired by the open-source finance manager [Securo](https://github.com/securo-finance/securo). **This is not the official Securo app** and is not affiliated with it.
