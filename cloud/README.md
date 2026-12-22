# iPhone hosting on Workers Free

The cloud build is separate from the PHP version. It uses one SQLite Durable Object for a personal inbox. The public site has local profiles. Anyone can open the site, but the inbox requires its own token. A profile password does not recover the inbox token. The phone submits a source label and one positive KRW amount over HTTPS. The Worker sees these fields and encrypts them at rest. This is not end-to-end encryption. No bank login, OTP, notification body, balance, or screenshot belongs in the request.

## Deployment from Windows

Use a Workers Free account, Node 22+, Git and Windows Credential Manager. In this folder run the following commands in a private terminal. Review Cloudflare permissions before approving. Use one account only and keep the same Windows credential entry for updates.

```powershell
npm.cmd install -g @napi-rs/keyring@1.3.0
npx.cmd --yes wrangler@4.176.2 login --use-keyring --scopes account:read user:read workers:write workers_scripts:write workers_routes:write
node setup.cjs check
node setup.cjs deploy
```

Wait for both the upload and secret installation. The first deployment rejects requests until configured. Only the printed production workers.dev URL is valid. For local runtime checks, install Miniflare as a development dependency and run `node check.cjs`. The build packages the tracked contact page with email draft fallback. PHP mail is unavailable on Workers.

## iPhone

1. Open the production URL in Safari, tap Share and Add to Home Screen. Launch from the icon before registering a KRW profile. Use a unique generated password of at least 12 characters. Use Face ID to lock the app if your iOS version offers that option.
2. In a private Windows terminal in this folder run `node setup.cjs write` for the submit token. Keep this token only in your personal shortcut. Do not share the shortcut or paste keys into chat. Close the terminal after use.
3. Duplicate the tested Shinhan Shortcut. Keep extraction. For testing use literal Text 12,500원. Add URL with the production address followed by /inbox.php. Add Get Contents of URL with method POST and header Authorization set to Bearer followed by one space and the submit token. Choose JSON and add two Text fields, source set to Shinhan and amount set to the test text. Preview the response using Quick Look. A successful test contains queued=true.
4. Open iPhone Inbox. Use `node setup.cjs read` privately on the PC to retrieve the separate review token. Enter it only on the real dashboard, never in the shortcut. Check for ₩12,500 and discard the test. Choose Remember to save the read token in the encrypted local profile. Sync runs on login and every 30 seconds with the dashboard visible and the dialog closed. Open the bell to review each alert. Only confirmed entries are recorded. Matching amounts on the same day are flagged for comparison. Use one device for imports. Disconnect removes the saved token.
5. Replace the test amount with the single payment amount variable. Stop if there are multiple matches, an OTP, balance, refund or transfer. Test each source separately. Supported labels are Shinhan, SOL Global, KB, Hyundai Card, T-money, Wallet and KakaoTalk. Do not enable two sources for the same purchase. Optional eventId deduplicates identical retries with the same source and stable ID. For deposits, travel and refunds, add the optional type keyword using the [Shortcut setup guide](shortcut-types.md).

Review within 24 hours. Date defaults to receipt date in Korea and category to Expenses. Correct the merchant, category and date before saving. Acknowledgement removes the queued payload. The device budget is local to the app and origin. Keep backups private since exported JSON is readable. The app hides when backgrounded and checks the one-minute lock on return. Avoid logging request bodies and keep Cloudflare two-factor authentication enabled.
