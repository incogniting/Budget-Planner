# Budget Planner

A personal budget dashboard for tracking spending across Korean banks, cards and transit. See what’s left this month, check upcoming bills and compare six months of spending. Start with a local browser profile and add encrypted sync or iPhone alerts when you need them.

**[Quick start](#quick-start) · [Screenshots](#screenshots) · [iPhone alerts](#iphone-alerts) · [Backups](#backups-and-recovery) · [Development](#development)**

![Light dashboard showing the monthly balance, spending by bank, recent purchases and paid rent](docs/dashboard.png)

## What you can do

- **Plan a month.** Set spending targets and savings goals, carry recurring entries forward and track debt repayments. Mark rent paid without entering a second expense.
- **Compare accounts.** Filter activity by Shinhan Bank, Shinhan Card, KB Kookmin, Hyundai Card or T-money. Link masked identifiers without entering a full account number.
- **Find a transaction.** Search history by merchant or bank and filter by category. Separate groceries from dining, rent from utilities, and transit from other travel costs.
- **Understand the totals.** Travel counts once in spending. Refunds reduce spending. Transfers between your own accounts are excluded from income and expenses.

The dashboard calculates available funds from your budget entries. Account cards show **net spending** for the selected period. Budget Planner does not sign in to a bank or fetch live account balances.

## Quick start

For a local demo, use Git, Python 3 and a modern browser. No JavaScript build step is needed for the basic dashboard.

```sh
git clone https://github.com/deurai000/Budget-Planner.git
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

The optional [BP2 setup](cloud/encryption.md) uses Shortcuts and Scriptable to process supported Korean won notifications on the phone. The sender encrypts the transaction before posting it to a private Cloudflare Worker.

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
