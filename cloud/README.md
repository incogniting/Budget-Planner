# iPhone hosting on Workers Free

The cloud build is separate from the PHP version. It uses one SQLite Durable Object for a personal inbox. Profiles start locally. The owner can enable one encrypted cloud account. Legacy shortcuts send structured fields that the Worker can read. See [encrypted alerts](encryption.md) for the offline sender. No bank login, OTP, notification body, balance, or screenshot belongs in the request.

## Deployment from Windows

Use a Workers Free account, Node 22+, Git and Windows Credential Manager. In this folder run the following commands in a private terminal. Review Cloudflare permissions before approving. Use one account only and keep the same Windows credential entry for updates.

```powershell
npm.cmd install -g @napi-rs/keyring@1.3.0
npx.cmd --yes wrangler@4.176.2 login --use-keyring --scopes account:read user:read workers:write workers_scripts:write workers_routes:write
node setup.cjs check
node setup.cjs deploy
```

Wait for both the upload and secret installation. The first deployment rejects requests until configured. Only the printed production workers.dev URL is valid. For local runtime checks, install Miniflare as a development dependency and run `node check.cjs`. The build packages the tracked contact page with email draft fallback. PHP mail is unavailable on Workers.

## Connect an iPhone

Use a private terminal in the deployment folder. The following commands display credentials. Keep them out of screenshots and source control.

| Command | Where the token belongs |
| --- | --- |
| `node setup.cjs read` | The dashboard’s iPhone Inbox on the receiving profile |
| `node setup.cjs write` | The private Shortcut’s authorization header |

For new setups, follow the [BP2 sender instructions](encryption.md). The older [structured Shortcut format](shortcut-types.md) sends readable fields to the Worker.

Queued alerts expire after 24 hours. With a connected KRW profile, the dashboard polls every 30 seconds while visible and the inbox dialog is closed. Eligible entries can be recorded automatically. Review uncertain matches on one device at a time.

## Encrypted cloud sync

On the original Safari profile, connect the inbox and choose Remember. Go to Profile, select Enable cloud sync, and wait for Synced. Sign in on the same site from another browser or the Home Screen using the exact same username and password. Use Login rather than registering a new local profile. Existing independent local accounts remain separate.

The first upload requires the inbox read token. The Worker holds one versioned encrypted budget per deployment. The 24-hour expiration applies only to pending alerts. The budget persists across sign-outs. It includes the inbox decryption key and any remembered read token. Login uses a password-derived bearer credential with a separate derivation from the AES key. Keep your password safe. There is no password reset or independent recovery key. A compromised browser or deployment could access unlocked data.

Changes upload after local saves and refresh while visible every 30 seconds. Check Profile for sync status before switching devices. The request limit is 1,500,000 bytes. Concurrent edits pause uploads. Export local JSON before choosing Load cloud copy, then manually reconcile missing changes. Ordinary JSON exports contain readable records and omit private keys. Use an encrypted backup for recovery.
