# Bank and travel alerts on iPhone

Use one shortcut for all four apps or duplicate it for each source. If you duplicate it, select just one app per trigger and disable the combined trigger. Keep the same URL and write token. Never send the notification body, a screenshot, a card number or a verification code.

## Edit the existing shortcut

Keep Text [App] → Set BankName and Text [Body]. Replace the old keyword filter that rejected deposits and refunds with these two Match Text actions. For both, select the output of Text [Body] as the input.

1. **Block unsafe or ambiguous alerts.** Match this pattern. If Matches has any value, Stop This Shortcut. End If.

   ```regex
   (?i)인증|비밀번호|거절|실패|예정|요청|한도|잔액|취소|OTP|verification|declined|cancelled|canceled|pending|balance|failed
   ```

2. **Find one transaction keyword.** Match this pattern.

   ```regex
   (?i)입금|급여|출금|결제|승인|사용금액|환불|이체|송금|충전|교통비|승차|하차|\b(?:deposit|salary|credited|withdrawal|debited|payment|purchase|refund|refunded|transfer|travel|transit|topup)\b
   ```

3. Count Items in the second Matches. If Count is not 1, Stop This Shortcut. End If. Get First Item from the second Matches and Set Variable **Type** to Item from List.
4. Keep your original amount Match Text on Text [Body], the amount count check and Set Variable **Amount**. Confirm the amount comes from the amount Matches. Keep the existing POST and add one JSON Text field called **type**. Select the **Type** variable for its value. Keep **source** = BankName and **amount** = Amount.
5. Test in a duplicate with its notification trigger off. Use a fixed source such as KB and replace Body with fictional text. For example, `입금 12,500원` should suggest Income. Discard the fictional entry. A message with two amounts or a blocked keyword should stop before POST. Keep review on until you verify your banks' actual alert formats.

## Recording rules

Deposits suggest Income, withdrawals suggest Expenses, and refunds reduce Expenses in the month received. These require review. Transfers and top-ups default to Transfer, excluded from totals. Verify both sides of transfers yourself. Use one record for an internal transfer or discard both notifications. The app does not match account numbers. T-money purchases and transit keywords suggest Travel. For other travel costs select Travel manually. This is a spending view, not a live bank balance.

Only the single keyword, amount and source leave the phone. If an app uses different wording the shortcut may skip a valid transaction. Older shortcuts without type still follow the old expense rules.
