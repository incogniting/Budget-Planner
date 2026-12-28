# Encrypted iPhone alerts with BP2

Use the [Cloudflare deployment](README.md) and a KRW profile. The PHP endpoint handles legacy alerts only.

## Pair the sender

1. Open **Profile → iPhone Inbox** and connect the read token. Expand **End-to-end encryption**. Select **Prepare iPhone script** if needed, then **Copy iPhone script**.
2. In Scriptable, create a script named **Budget Seal** and paste the copied code. To update an existing sender, replace its contents using the same receiving profile.
3. Create a manual test shortcut. Pass a **Dictionary** to Budget Seal with two text fields, `source` and `text`. A JSON string also works. Use this fictional example.

```json
{
  "source": "SOL Global",
  "text": "출금 1,000원 TEST 123-***-*00001"
}
```

This example deliberately omits the timestamp so it should go to review. An optional stable `eventId` helps identify retries. The optional `receivedAt` field accepts an ISO timestamp.

## Send the encrypted result

1. If **Script Result** does not start with `BP2`, stop the shortcut. The script can return `SKIP` for unsupported or unsafe alerts.
2. In **Get Contents of URL**, POST to your own Worker URL ending in `/inbox.php`. Set the `Authorization` header to `Bearer <write-token>`. Use a JSON body with a single text field named `sealed` whose value is **Script Result**.
3. Open the inbox on the receiving profile. Verify the encrypted test amount, then discard it. If it fails, check the two token roles and the profile used to copy the script.
4. For live automation, replace the test values with **App** and **Body** from a trusted bank notification. Use a Dictionary so quotes and line breaks are preserved. Limit triggers to intended banking apps. Never forward passwords, verification codes or unrelated messages.
5. After testing every sender, you can select **Block unencrypted alerts** while reviewing a verified encrypted alert. This permanently rejects legacy submissions.

## What stays private

Budget Seal parses the notification locally and encrypts the event using the receiver’s public key. The relay can see timing, network metadata, authorization information and the configured rent rule. Encryption does not prove that the bank originated a message. Keep the write token private and check ambiguous events.

The receiving profile holds the private key. Encrypted cloud sync and encrypted recovery backups can preserve it. Ordinary exports omit it. If all copies are lost, previously sealed alerts cannot be recovered.
