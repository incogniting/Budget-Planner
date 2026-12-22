# Private iPhone alerts

Use the Cloudflare build. The PHP endpoint supports legacy alerts only.

1. Open the bell in the device and browser profile where you review transactions. Connect with the read token if needed. Expand **End-to-end encryption**, tap **Prepare iPhone script**, then **Copy iPhone script**.
2. On iPhone create a Scriptable script named **Budget Seal** and paste the copied code. It contains a public key and TweetNaCl 1.0.3. Keep the receiving profile. Its private key is saved in the local password-encrypted vault and excluded from exports. If the profile is lost, prepare a new script and replace every sender. Pending old alerts cannot be recovered without the old key.
3. First test in a separate manual Shortcut. Add Text with three lines containing KB, 12500 and payment. Add Scriptable **Run Script**, choose **Budget Seal** and set its Parameter to the Text output. Use your existing URL and write authorization in Get Contents of URL. Send POST JSON with only one Text field named **sealed** set to the Run Script result. Never send raw fields alongside it.
4. Check the bell for an end-to-end encrypted KB expense of ₩12,500. Update every automation using the same steps after amount extraction. Replace the three sample lines with the BankName, Amount and Type variables. The third line may be omitted for legacy expenses. Keep all existing filters.
5. While reviewing a verified encrypted alert, select **Block unencrypted alerts** once every automation is ready. This permanently rejects legacy posts. Discard the sample. Older queued alerts remain under their previous protection until removed or expired.

Each sender uses an ephemeral TweetNaCl box key and nonce per message, with fixed-size padding. The relay sees timing, network metadata, tokens and the separately configured rent rule. It cannot read the sealed transaction from storage alone. Trust in the installed sender, receiving device and delivered dashboard code remains necessary. Anyone with the public key and write token could submit fabricated alerts. Always review before adding. Neither sender identity nor bank origin is cryptographically verified.
