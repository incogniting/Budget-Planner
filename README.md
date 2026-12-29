# Budget Planner

**[Open Budget Planner](https://budget-multiuser.deurai000-budget.workers.dev/) · [First-time setup for iPhone and Android](docs/setup.md)**

A personal budget dashboard for tracking spending across Korean banks, cards and transit. Track spending by day, budget month or calendar year. Use the web app on iPhone, Android or desktop. The hosted multi-user edition gives each user a separate encrypted budget.

**[Phone setup](#phone-setup) · [Analytics](#analytics) · [Quick start](#quick-start) · [Screenshots](#screenshots) · [iPhone alerts](#iphone-alerts) · [Backups](#backups-and-recovery) · [Development](#development)**

![Light dashboard showing the monthly balance, spending by bank, recent purchases and paid rent](docs/dashboard.png)

## What you can do

- **Plan a month.** Choose when your budget month begins, carry recurring entries forward and track debt repayments. Mark rent paid without entering a second expense.
- **Compare accounts.** Filter activity by Shinhan (bank and card together), KB Kookmin, Hyundai Card or T-money. Link masked identifiers without entering a full account number.
- **Find a transaction.** Search history by merchant or bank and filter by category. Separate groceries from dining, rent from utilities, and transit from other travel costs.
- **Understand the totals.** Travel counts once in spending. Refunds reduce spending. Transfers between your own accounts are excluded from income and expenses.

The dashboard calculates available funds from your budget entries. Account cards show **net spending** for the selected period. Budget Planner does not sign in to a bank or fetch live account balances.

## Phone setup

Open the [shared multi-user website](https://budget-multiuser.deurai000-budget.workers.dev/). The GitHub repository contains the source code. Personal deployments and the shared site have separate accounts. Use the same website on every device.

| Feature | iPhone | Android |
| --- | --- | --- |
| Home Screen access, manual entries and analytics | Yes | Yes |
| Encrypted sync on the shared site | Yes | Yes |
| Capture bank notifications on this phone | Shortcuts and Scriptable, where supported | No Android sender included |

### iPhone

1. Open the shared site in Safari. Tap **Share → Add to Home Screen**, turn on **Open as Web App** if shown, then tap **Add**. See [Apple’s guide](https://support.apple.com/guide/iphone/iphea86e5236/ios).
2. Launch the icon. Tap **Register** and choose a username and a unique password of at least 12 characters. If you already registered on the shared site, sign in instead.
3. Tap **+** to add a transaction. For automatic capture, follow [Setup for iPhone](docs/setup-iphone.md).

### Android

1. Open the same site in Chrome. Tap **⋮ → Install and create shortcut → Install**. Some versions show **Add to Home screen** or **Create shortcut**. You can also use a browser bookmark. See [Chrome’s guide](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=en).
2. Launch the icon. Register once or sign in with your existing shared-site username and password. Check **Profile** for sync status.
3. Tap **+** and enter the amount, description, category, date and bank. Save and check **History**. Chrome cannot read other apps’ bank alerts through this dashboard. If you already capture alerts on an iPhone, recorded transactions can sync to Android through the same account.

Keep your password safe. There is no password reset. Before switching devices, verify sync and save an encrypted backup. For a personal deployment, enable cloud sync from the original browser profile before signing in elsewhere.

## Analytics

Choose **Analytics**, select a bank or all accounts, and use the period controls. The balance, category totals and charts follow the selection. Each graph compares six consecutive periods ending with the selected one. Expand a graph for exact values.

| Control | What it includes |
| --- | --- |
| **Year** | Choose a calendar year, January 1 through December 31. |
| **Month** | Tap the month heading and select a budget month. With a start day of 10, December includes December 10 through January 9. |
| **Day** | Pick an exact calendar date. The chart includes that day and the previous five days. |

Under **Profile → Settings → Payday (optional)**, leave **Off · Calendar month** selected to track from the first through the last day of each month. This is the default for new shared accounts. If you prefer a payday cycle, choose a day from 2 to 28. This changes reports without moving transaction dates. Use **History → Find a day** to inspect individual entries.

## Quick start

For a local demo, use Git, Python 3 and a modern browser. No JavaScript build step is needed for the basic dashboard.

```sh
git clone https://github.com/incogniting/Budget-Planner.git
cd Budget-Planner
python -m http.server 8000 --bind 127.0.0.1
```

1. Open [127.0.0.1:8000](http://127.0.0.1:8000) and select **Register**. Use a unique password and fictional data for testing.
2. Select **Add entry** to record income, then add a purchase under **Expenses → Groceries**.
3. Check **Home** for the updated balance and **History** for the purchase. Open **Analytics** to compare months.

Keep using the same browser profile and address to access local records. The local preview runs without a cloud account. For cross-device sync and the encrypted iPhone inbox, follow the [Cloudflare setup guide](cloud/README.md).

## Screenshots

<table>
<tr>
<th width="72%">Analytics · Dark theme</th>
<th width="28%">History · Mobile</th>
</tr>
<tr>
<td valign="top"><img src="docs/charts.png" alt="Six monthly trends for expenses, travel, bills, savings, debt and income"></td>
<td valign="top"><img src="docs/mobile.png" alt="Mobile history with merchant search, category filter and transaction amounts"></td>
</tr>
</table>

All screenshots use fictional records. The interface supports English and Korean, with light and dark themes.

## iPhone alerts

**[Setup for iPhone](docs/setup-iphone.md)** includes the encrypted test, Shortcuts actions and per-account key setup.

The optional [BP2 setup](cloud/encryption.md) uses Shortcuts and Scriptable to process supported Korean won notifications on the phone. The sender encrypts the transaction before posting it to a private Cloudflare Worker.

### Configure the shared site

1. Install [Scriptable](https://scriptable.app/). In Budget Planner, open the bell → **End-to-end encryption → Copy iPhone script**. Paste into a new Scriptable script named **Budget Seal**.
2. In Shortcuts, create a personal automation for notifications from your banking apps if that trigger is available. Choose **Run Immediately**. For bank SMS, use a Message trigger restricted to a trusted sender.
3. Add a Dictionary with two text fields. Set `source` to the app name and `text` to the notification title and body on separate lines. For SMS use the bank name and message body. Select the trigger variables so each run uses the new alert.
4. Convert the dictionary to JSON text and pass it as the Text input of Scriptable’s **Run saved script → Budget Seal**. Turn off **Show When Run** and **Open When Run**. Stop if the script result does not begin with `BP2`.
5. In **Profile → Account & iPhone setup**, copy your inbox URL and Authorization value. In Shortcuts add **Get Contents of URL** with that URL, method **POST**, header `Authorization` set to the full copied value, and JSON body containing only `sealed` set to **Script Result**. Keep the credentials and shortcut private.
6. Verify one alert appears once in History or the inbox. Check locked-screen behavior on your own phone. The trigger and permissions depend on your device.

### How alerts are processed

1. **Capture.** Shortcuts passes the app name and alert text to the Budget Seal script.
2. **Queue.** The Worker holds encrypted alerts for up to **24 hours**. A successful submission means the alert is queued.
3. **Record or review.** While the dashboard is visible and the inbox dialog is closed, it checks for alerts every 30 seconds. Eligible transactions are recorded automatically. Review unclear transfers, reversals and possible duplicates in the inbox.

For example, a ₩4,900 purchase can produce bank, card and Wallet alerts. If the merchant, amount and timing match, the inbox can offer to link a second alert to the existing purchase. Equal amounts alone do not prove two payments are the same.

Opening the dashboard is necessary to process pending alerts. Check your automation on the actual phone before relying on locked-screen capture. The [legacy PHP inbox](docs/iphone.md) is a separate setup.

## Backups and recovery

| Option | What to expect |
| --- | --- |
| Local profile | Records are encrypted in browser storage. Clearing site data can remove the only copy. |
| Encrypted cloud sync | One encrypted budget per Worker deployment. Enable sync from the original profile, then sign in with the same credentials on another device. |
| Encrypted backup | Includes budget data and available recovery material, including the inbox private key and remembered read token. Protect the file and keep its password separately. |
| CSV and ordinary JSON | Readable exports for reporting or data transfer. They omit inbox recovery keys. |

Use **Profile → Export Encrypted Backup** before switching devices or restoring data. Restoring a backup replaces the current profile’s records. There is no password reset. Keep credentials, personal scripts, exports and real bank notifications out of commits and issue reports.

## Development

The dashboard uses HTML, CSS and vanilla JavaScript. The optional backend uses Cloudflare Workers and SQLite-backed Durable Objects.

| Area | Start here |
| --- | --- |
| Dashboard and charts | [index.html](index.html) · [dashboard.js](dashboard.js) · [dashboard.css](dashboard.css) |
| Transactions and accounts | [script.js](script.js) · [accounts.js](accounts.js) |
| Profiles, recovery and sync | [profile.js](profile.js) · [backup.js](backup.js) · [cloud/sync.js](cloud/sync.js) |
| Capture and duplicate checks | [secure.js](secure.js) · [cloud/parser.mjs](cloud/parser.mjs) · [cloud/reconcile.mjs](cloud/reconcile.mjs) · [inbox.js](inbox.js) |
| Hosting and build | [cloud/worker.mjs](cloud/worker.mjs) · [cloud/build.mjs](cloud/build.mjs) |

### Run the tests

Use Node.js 22 or newer. The root inbox test also requires PHP 8 with PDO SQLite and OpenSSL. Set `PHP_BIN` if PHP is outside your PATH.

```sh
node --test tests/*.cjs
cd cloud
npm ci
npm run build
npm test
npm run check
```

Run `npm run check:sync` from `cloud/` with a compatible Playwright WebKit browser installed to test cross-device restore and conflict handling. Rebuild after editing the sender or parser so the tests exercise the latest generated code.

For changes to notification handling, include a fictional alert and the expected result. Test both a duplicate alert and a separate purchase for the same amount.

---

**[Setup for iPhone](docs/setup-iphone.md)**
