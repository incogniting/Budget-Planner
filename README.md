# Budget Planner

[Set up the iPhone transaction inbox](docs/iphone.md) to submit structured KRW payments from Shortcuts and review them in the dashboard. This optional feature requires a configured HTTPS PHP host.

A browser-based dashboard for answering two monthly budgeting questions. Where did my money go, and how much can I still spend?

Built with HTML, CSS, and vanilla JavaScript. The interface supports English and Korean, with light and dark themes.

![English dashboard showing income, expenses, bills, savings, debt and available funds in Korean won](docs/dashboard.png)

## Plan a month

- Record income, expenses, bills, savings, and debt. Mark recurring entries to carry them forward.
- Set category targets and track progress toward individual savings goals.
- Log debt payments and review the outstanding balance. Available funds subtract payments made during the selected period, so an unpaid balance does not count as money already spent.
- Compare two months side by side and inspect the breakdown by category.
- Import or export transactions as CSV or JSON. JSON backups include transactions, debt payments, goals and preferences. Restoring a backup replaces this profile’s budget after confirmation. Older JSON arrays and CSV merge transactions only.

## Try it locally

Clone the repository and run a local server with Python 3. No build step or package installation is required.

```sh
git clone https://github.com/deurai000/Budget-Planner.git
cd Budget-Planner
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost on port 8000](http://127.0.0.1:8000), select **Register**, and create a demo profile with a unique test password. Add a salary and a few expenses, then switch the language or theme in the header.

![Korean light theme showing category charts, monthly comparisons and transaction controls](docs/charts.png)

Both screenshots use fictional transactions.

## Privacy and limitations

**Use sample data only.** This is a portfolio project. The login separates local profiles, and each profile requires its password after reloading.

- On first sign-in, existing records migrate to AES-GCM encrypted storage using a separate password-derived key. Sign in to each old profile to migrate it. Usernames and display preferences remain visible. Clearing site data deletes profiles. No cloud sync or password recovery.
- New passwords use salted PBKDF2 with SHA-256 via Web Crypto. Password hashing does not encrypt the budget.
- CSV and JSON files contain readable transaction details. Keep exports private and import only trusted files.
- The contact form sends only the submitted fields to contact.php. Static hosts offer an email draft instead. External fonts may make network requests.

## Contact delivery and tests

Use PHP 8 with a configured mail transport for delivery. Run `php -S 127.0.0.1:8000` for local development. Configure server-side rate limits before public deployment. Acceptance by the mail transport does not guarantee inbox delivery.

Run `node --test tests/profile.test.cjs` with Node 22 or newer.

## Project files

| File | Purpose |
| --- | --- |
| [index.html](index.html) | Dashboard, transaction forms, and settings |
| [script.js](script.js) | Local profiles, calculations, charts, translations, and data transfer |
| [style.css](style.css) | Layout, themes, and print styles |
| [about.html](about.html), [contact.html](contact.html), [font.html](font.html) | Project notes, contact preview, and typeface selection |
