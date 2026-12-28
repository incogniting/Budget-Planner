# Budget Planner for friends

This is an invitation-only Cloudflare deployment. It has a separate origin and Durable Object namespace. Never use the personal setup script, personal credentials, or default Wrangler config for it.

## Join on iPhone

1. Open your own invitation link in Safari. Choose Register, create a username and use a unique password of at least 12 characters. Save it in your password manager. Whoever registers first claims the space. There is no password recovery.
2. In Profile → Private links & iPhone setup, copy and save your sign-in link. Open it to sign in on other devices. The same link works after you register without the invitation fragment. Keep an encrypted backup separately.
3. Open the bell → End-to-end encryption → Copy iPhone script. Save the copied script as Budget Seal in Scriptable. Each account has its own receiver key. Never use someone else's sender or authorization.
4. In Shortcuts, create an automation for notifications from supported banking apps where available. Select Run Immediately. Use a Dictionary with two Text fields. Set source to the notification App name and text to the notification Title and Body separated by a newline. Use the notification variables. For SMS use a separate trusted bank sender trigger and the corresponding bank name.
5. Pass the dictionary as JSON text to Scriptable → Run saved script → Budget Seal. Set the Text input to that JSON. Turn off Show When Run and Open When Run. If Script Result does not begin with BP2, stop the shortcut.
6. In Profile → Private links & iPhone setup, copy the inbox URL into Get Contents of URL. Use POST, header Authorization with the entire copied Authorization value, and JSON body with only one Text field named sealed containing the Script Result variable. Do not send the original text, bank name or amount separately. Keep the shortcut private.
7. Check that one eligible transaction appears once. Confirm on the actual iPhone that the automation runs when locked. Some OS configurations or actions may require unlocking. Only use trusted banking sources and keep automation permissions limited.

Eligible alerts post to a private encrypted queue. Open the signed-in KRW dashboard within 24 hours. It polls while visible, records qualifying transactions, and leaves ambiguous items for review. The server cannot run local reconciliation while the dashboard is closed. Duplicate detection relies on available transaction evidence. Keep an eye on uncertain matches.

## Operator workflow on Windows

Run from cloud/ with the existing project test dependencies, WebKit and Wrangler installed.

~~~powershell
node build-friends.mjs
node friends-check.cjs
npm.cmd test
$env:FRIENDS_SUBDOMAIN = "<your-workers-subdomain>"
node friends-config.cjs 5
npx.cmd wrangler deploy --config wrangler.friends.jsonc
~~~

The number adds that many new invitations. Use 0 for redeploys. Keep %LOCALAPPDATA%\BudgetPlanner\Friends\deployment.json safe to retain the existing Worker name and allowlist. Never distribute this file. Send one Invitation-NN.txt link privately per person. Avoid preview services, link shorteners and group chats. The fragment is removed by the client and sent only as a claim header on registration. Once claimed, a link alone cannot replace the account or read the budget.

The operator controls deployed code, infrastructure and availability. Use trusted devices. Browser storage is scoped by space for convenience, not a separate security origin per user. Sign out on shared devices. Cloud sync relies on the user's password. No self-service reset, sender rotation or account deletion is provided in this version.
