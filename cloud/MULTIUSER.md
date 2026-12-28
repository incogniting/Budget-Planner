# Budget Planner Multi-User

Anyone with the shared URL can register. This site uses a separate Worker and namespace. Existing invitation and personal accounts remain on their original sites. Never deploy this build with either original config.

## Join on iPhone

1. Open the shared URL in Safari. Choose Register and choose a username and a unique password of at least 12 characters. Use a pseudonym since registration reveals username availability. There is no password recovery.
2. Save the same URL and login for all your devices. Keep a separate encrypted backup.
3. Open the bell → End-to-end encryption → Copy iPhone script. Save the copied script as Budget Seal in Scriptable. Each account has its own receiver key. Never use someone else's sender or authorization.
4. In Shortcuts, create an automation for notifications from supported banking apps where available. Select Run Immediately. Use a Dictionary with two Text fields. Set source to the notification App name and text to the notification Title and Body separated by a newline. Use the notification variables. For SMS use a separate trusted bank sender trigger and the corresponding bank name.
5. Pass the dictionary as JSON text to Scriptable → Run saved script → Budget Seal. Set the Text input to that JSON. Turn off Show When Run and Open When Run. If Script Result does not begin with BP2, stop the shortcut.
6. In Profile → Account & iPhone setup, copy the inbox URL into Get Contents of URL. Use POST, header Authorization with the entire copied Authorization value, and JSON body with only one Text field named sealed containing the Script Result variable. Do not send the original text, bank name or amount separately. Keep the shortcut private.
7. Check that one eligible transaction appears once. Confirm on the actual iPhone that the automation runs when locked. Some OS configurations or actions may require unlocking. Only use trusted banking sources and keep automation permissions limited.

Eligible alerts post to a private encrypted queue. Open the signed-in KRW dashboard within 24 hours. It polls while visible, records qualifying transactions, and leaves ambiguous items for review. The server cannot run local reconciliation while the dashboard is closed. Duplicate detection relies on available transaction evidence. Keep an eye on uncertain matches.

## Operator workflow on Windows

Run from cloud/ with the existing project test dependencies, WebKit and Wrangler installed.

~~~powershell
node build-friends.mjs
node friends-check.cjs
npm.cmd test

npx.cmd wrangler deploy --config wrangler.multiuser.jsonc
~~~

Monitor public usage and storage. Per-IP limits are approximate per Cloudflare location. They do not cap total registrations or costs. Do not deploy with the personal or invitation config.

The operator controls deployed code, infrastructure and availability. Use trusted devices. Browser storage is scoped by space for convenience, not a separate security origin per user. Sign out on shared devices. Cloud sync relies on the user's password. No self-service reset, sender rotation or account deletion is provided in this version.
