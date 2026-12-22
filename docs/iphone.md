# iPhone transaction inbox

This is a single-owner inbox. The phone can submit transactions but cannot read them. Open the dashboard in your intended KRW profile, select **iPhone Inbox**, enter the read token and review each transaction. Adding an entry saves it to this browser's encrypted profile before removing the queued copy. Discard removes it without recording a payment. Choose Remember to save the read token in the encrypted local profile. Sync runs on login and every 30 seconds with the dashboard visible and the dialog closed. Open the bell to review each alert. Only confirmed entries are recorded. Matching amounts on the same day are flagged for comparison. Use one device for imports. Disconnect removes the saved token.

## Hosting

GitHub Pages cannot run PHP. Serve the dashboard and inbox.php together from a trusted HTTPS host with PHP 8.1+, OpenSSL and PDO SQLite. Keep the previous site available until you migrate any existing budget using JSON export and restore. Profiles are local to each browser and site address.

1. Create a private writable directory outside the document root and outside cloud-sync folders. Set BP_DIR to its absolute path. Use persistent storage with access restricted to the PHP service account.
2. Generate three different secrets by running the following command three separate times on a trusted computer.

   ```sh
   php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"
   ```

3. Set these server environment variables in the hosting control panel. Never commit them or put them in a URL.
   - BP_KEY encrypts queue records. Keep it on the server. Changing it makes existing records unreadable.
   - BP_WRITE goes into the iPhone shortcut only. Rotate if the shortcut is shared.
   - BP_READ goes into the dashboard inbox only. Anyone with this token can read and discard pending items.
4. Require HTTPS at the host, forward the Authorization header, set HTTPS=on for trusted TLS termination, limit POST traffic and disable logging of request bodies and authorization headers. Keep secrets out of diagnostic pages. Do not expose the PHP development server or XAMPP to the internet.
5. Deploy index.html, script.js, profile.js, style.css, inbox.js, inbox.php and the other public site files. Exclude .git, tests and private configuration. Use a fixed domain. Test with fictional data first.

The server processes the fields in memory and encrypts queued data at rest. Acknowledged entries retain only their keyed ID and creation time for retry detection. Entries expire after seven days and are cleaned up on the next authorized request. Maximum 5,000 entries including receipts. Backups of server storage may outlive this window.

## Existing Shortcut

Keep Quick Look until the endpoint is online. Test a copy with fictional values before enabling real captures. Only send a single verified payment amount. If the shortcut returns multiple matches, a balance, a cancellation, a transfer, or a verification code, stop for manual review. For an amount-only scanner restrict the trigger to purchase alerts. Do not send the entire message or screenshot.

1. Add **URL** with your actual HTTPS address ending in /inbox.php.
2. Add **Get Contents of URL**. Expand options, choose **POST**, and set the **Authorization** header to **Bearer** followed by a space and your BP_WRITE value.
3. Select **JSON** for Request Body. Add Text fields **source** = Shinhan and **amount** = 12,500원. For live use replace the sample amount with the scanner's single amount variable. JSON sets the Content-Type header automatically.
4. Add **Quick Look** after the request to inspect the response during testing. Look for queued=true, then check the dashboard. Remove this last preview once confirmed.
5. For other shortcuts use one source per submission from Shinhan, SOL Global, KB, Hyundai Card, T-money, Wallet or KakaoTalk. These are labels only. Each requires an existing capture method on the phone.

Optional text fields include merchant, date (yyyy-MM-dd, defaults to Seoul receipt date), category (Expenses, Bills, Income, Savings or Debt) and eventId (a stable non-sensitive identifier for the same event, reused on retries). Do not use account or card numbers. Without eventId, each submission is separate. Same-day matches on amount show a review warning after one is recorded. Use only one source per purchase when possible. Debt adds a debt entry, so use the dashboard payment feature for repayments instead.

## Local test

With Node 22+ and PHP available, run `node --test tests/*.test.cjs`. Set PHP_BIN to the full PHP executable path if needed. The test starts a temporary loopback server with disposable secrets and simulated dashboard controls. It does not contact a bank or iPhone.
