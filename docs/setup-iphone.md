# Setup for iPhone

[Open Budget Planner](https://budget-multiuser.deurai000-budget.workers.dev/) · [Get Scriptable](https://scriptable.app/) · [Get Shortcuts](https://apps.apple.com/app/shortcuts/id915249334)

Use this guide for the **shared website**. You can stop after step 1 if you only want to enter payments manually. For your own separately hosted personal Worker, use the [personal BP2 guide](../cloud/encryption.md) for its separate read and write tokens.

## 1. Install and sign in

1. Open Budget Planner in Safari. Tap **Share → Add to Home Screen**. Turn on **Open as Web App** if offered, then tap **Add**.
2. Open the Home Screen icon. Choose **Register** once. Use a unique username and a password of at least 12 characters. Save your password. There is no password reset. Already registered on this site? Choose **Login**.
3. Under **Profile → Settings**, select Korean won (₩) for automatic bank capture. Leave **Payday (optional)** set to **Off · Calendar month** unless you want a different monthly start date. Save settings.
4. Install **Scriptable** and open **Shortcuts**. Allow notifications in your bank app. No full account number, bank login or card PIN is needed.

## 2. Find your keys and pair Scriptable

Use the same Budget Planner account for all three items. Copy each item only when you are ready to paste it.

| Where to tap | What to do with the result |
| --- | --- |
| Bell → End-to-end encryption → **Copy iPhone script** | Paste into Scriptable in this step. The script includes your public encryption key. |
| Profile → Account & iPhone setup → **Copy inbox URL** | Paste into the URL action in step 4. |
| Profile → Account & iPhone setup → **Copy Authorization** | Paste the complete value into the Authorization header in step 4. It already includes the word Bearer. |

The shared app creates the keys for you. Your signed-in profile uses the private key to decrypt alerts. You never need to paste that key into Shortcuts. Treat the Authorization value like a password. Keep it out of screenshots, shared shortcuts and GitHub.

1. Open the bell, expand **End-to-end encryption** and tap **Copy iPhone script**. If **Prepare iPhone script** appears, tap it first.
2. In Scriptable, tap **+**, paste the complete script, name it **Budget Seal**, and save it.
3. Run it from Shortcuts with input. Running it by itself has no notification to process.

## 3. Make a test Shortcut

In **Shortcuts → Shortcuts**, tap **+**. Name the shortcut **Budget test**. Search for each action and add it in this order.

1. **Dictionary** → add two **Text** fields using this fictional example.

   | Key | Value |
   | --- | --- |
   | `source` | `SOL Global` |
   | `text` | `출금 1,000원 TEST 123-***-*00001` |

2. **Get Text from Input** → select the **Dictionary** output. This gives the script JSON text and preserves quotes and line breaks.
3. **Scriptable → Run Script** → choose **saved script** named **Budget Seal**. Expand the arrow, set **Input Type → Text**, then **Add New Item** and select the **Text** output from step 2. Turn off **Show When Run** and **Open When Run**.
4. Add **If**. Select **Script Result** from Budget Seal, choose **does not begin with** and enter `BP2`. Put **Stop This Shortcut** inside the If block. Leave Otherwise empty. Add the next actions below **End If**. If only **begins with** is available, put **Stop This Shortcut** under **Otherwise** instead.

When selecting an output, tap the field and choose **Select Variable** or **Select Magic Variable**. Tap the output of the indicated action. Names such as *Script Result* refer to live variables, not words to type.

## 4. Send only the encrypted result

1. Add **URL**. Paste the value from **Copy inbox URL**.
2. Add **Get Contents of URL**. Select the previous URL action and expand the arrow.

   | Setting | Value |
   | --- | --- |
   | Method | POST |
   | Headers → Add New Header | Name `Authorization`, value from **Copy Authorization** |
   | Request Body | JSON |
   | Add New Field → Text | Key `sealed`, value **Script Result** from Budget Seal |

   Keep only the single JSON field. Do not send the original notification, source, amount, token or account details in the body.
3. Add **Quick Look** with **Contents of URL** for the test. Tap ▶. Check that the destination matches your Budget Planner site before allowing the request.
4. A response containing `"queued":true` confirms delivery. Open the dashboard and check the bell. The example has no timestamp, so expect a review item for ₩1,000. **Discard** the test. If it was recorded, remove only the fictional test entry from History.

## 5. Capture real bank notifications

1. In **Shortcuts → Automation**, tap **+**. If your device offers a notification trigger, choose only trusted banking apps such as SOL Global, KB스타뱅킹, 현대카드 or MobileTmoney. Choose **Run Immediately** where available.
2. In the automation editor, recreate the actions from steps 3 and 4 without Quick Look. Replace the two sample values with variables from the trigger. Never run the unchanged test shortcut for live alerts.
   - **source** → **App** name.
   - **text** → **Title**, a line break, then **Body**. Include the title because some banks put the amount there. Use **Body** alone if the title is unavailable.
3. For bank SMS, create a separate **Message** automation restricted to a trusted bank sender. Set **source** to the bank name, such as `Shinhan`, and **text** to the incoming message content. If your iPhone has no app notification trigger, use supported SMS or manual entry.
4. Keep the BP2 check and the encrypted POST. Do not forward verification codes or unrelated messages. Approve the automation’s permissions when prompted.
5. After the next normal purchase, check that the amount appears once in History or the inbox. Test again with the phone locked before relying on unattended capture. Availability depends on device permissions and the trigger.

## 6. Check delivery

The dashboard checks the queue every 30 seconds while visible with the inbox closed. Open it within 24 hours. Clear matches can record automatically. Check the bell for ambiguous amounts, transfers or possible duplicates.

| Symptom | What to check |
| --- | --- |
| Missing notification input | Confirm the saved script receives the Dictionary converted to Text. |
| SKIP | The sender filtered the alert. Keep the BP2 check enabled. |
| Red variable | Reselect the output from the action above it. The sealed field always uses Budget Seal’s Script Result. |
| Request declined | Recopy the URL and Authorization from the same profile. Check POST, one Bearer prefix and only the sealed field. |
| Queued but missing | Check History, the bell, the account, KRW currency and the selected dates. Verify Scriptable contains the current profile’s script. |

[Open Budget Planner](https://budget-multiuser.deurai000-budget.workers.dev/) · [Back to README](../README.md)
