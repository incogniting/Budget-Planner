
const SOURCES = Object.freeze({
  "SOL Global": "SOL Global",
  "신한은행": "Shinhan",
  "Shinhan": "Shinhan",
  "신한카드": "Shinhan Card",
  "Shinhan Card": "Shinhan Card",
  "1544-7200": "Shinhan Card",
  "KB스타뱅킹": "KB",
  "국민은행": "KB",
  "KB": "KB",
  "현대카드": "Hyundai Card",
  "Hyundai Card": "Hyundai Card",
  "MobileTmoney": "T-money",
  "모바일티머니": "T-money",
  "티머니": "T-money",
  "T-money": "T-money",
  "Wallet": "Wallet",
  "Apple Wallet": "Wallet",
  "KakaoTalk": "KakaoTalk"
});

const KST_OFFSET = 9 * 60 * 60 * 1000;

function normalizeSource(source) {
  const name = source.trim();

  return Object.hasOwn(SOURCES, name)
    ? SOURCES[name]
    : null;
}

function detectType(text) {
  if (/승인취소|결제취소|환불|refund|reversal|cancel/i.test(text))
    return "refund";

  if (/충전|top[ -]?up/i.test(text))
    return "topup";

  if (/입금|deposit|credited/i.test(text))
    return "deposit";

  if (/출금|withdrawal|debited/i.test(text))
    return "withdrawal";

  if (/승인|결제|approval|payment|purchase/i.test(text))
    return "payment";

  if (/이체|송금|transfer/i.test(text))
    return "transfer";

  return "unknown";
}

function extractAmount(text) {
  // Remove balance, cumulative spending and credit limits.
  const cleaned = text.replace(
    /(?:가용잔액|잔액|balance|누적(?:금액)?|이용가능금액|이용한도)[ \t]*[:：]?[ \t]*(?:KRW[ \t]*)?[\d,]+[ \t]*(?:원|KRW)?/gi,
    ""
  );

  // Horizontal whitespace only.
  // Prevents timestamps from being interpreted as amounts.
  const matches = [
    ...cleaned.matchAll(
      /(?:\bKRW[ \t]+(\d+(?:,\d{3})*)(?![\d,])|(?<![\d,:])(\d+(?:,\d{3})*)[ \t]*(?:원|KRW\b))/gi
    )
  ];

  // Never guess between multiple transaction amounts.
  if (matches.length !== 1) return null;

  const amount = Number(
    (matches[0][1] || matches[0][2]).replace(/,/g, "")
  );

  return Number.isSafeInteger(amount) && amount > 0
    ? amount
    : null;
}

function extractTimestamp(text, receivedAt) {
  const pad = value => String(value).padStart(2, "0");

  function makeDate(y, m, d, h, min, s) {
    const year = Number(y);
    const month = Number(m);
    const day = Number(d);
    const hour = Number(h);
    const minute = Number(min);
    const second = Number(s || 0);

    if (
      month < 1 || month > 12 ||
      day < 1 || day > 31 ||
      hour < 0 || hour > 23 ||
      minute < 0 || minute > 59 ||
      second < 0 || second > 59
    ) {
      return null;
    }

    const value =
      `${year}-${pad(month)}-${pad(day)}T` +
      `${pad(hour)}:${pad(minute)}:${pad(second)}+09:00`;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return null;

    const kst = new Date(date.getTime() + KST_OFFSET);

    if (
      kst.getUTCFullYear() !== year ||
      kst.getUTCMonth() + 1 !== month ||
      kst.getUTCDate() !== day
    ) {
      return null;
    }

    return date;
  }

  // Full timestamp: YYYY.MM.DD HH:mm:ss
  const full = text.match(
    /(\d{4})[./-](\d{1,2})[./-](\d{1,2})[ \t]+(\d{1,2}):(\d{2})(?::(\d{2}))?/
  );

  if (full) {
    const [, y, m, d, h, min, s] = full;
    const date = makeDate(y, m, d, h, min, s);

    return {
      occurredAt: date ? date.toISOString() : null,
      timePrecision: date
        ? (s ? "second" : "minute")
        : "unknown"
    };
  }

  // Short timestamp: MM/DD HH:mm
  const short = text.match(
    /(?<![\d./-])(\d{1,2})[./-](\d{1,2})[ \t]+(\d{1,2}):(\d{2})(?::(\d{2}))?/
  );

  if (short) {
    const [, m, d, h, min, s] = short;
    const received = new Date(receivedAt);

    const year = new Date(
      received.getTime() + KST_OFFSET
    ).getUTCFullYear();

    const candidates = [year - 1, year, year + 1]
      .map(y => makeDate(y, m, d, h, min, s))
      .filter(Boolean)
      .sort((a, b) =>
        Math.abs(a - received) - Math.abs(b - received)
      );

    if (candidates.length) {
      return {
        occurredAt: candidates[0].toISOString(),
        timePrecision: s ? "second" : "minute"
      };
    }
  }

  return {
    occurredAt: null,
    timePrecision: "unknown"
  };
}

function extractAccount(text) {
  const labelled = text.match(
    /(?:계좌(?:번호)?|account|카드(?:번호)?|card)[ \t]*[:：]?[ \t]*([\d*-]{4,})/i
  );

  if (labelled) {
    return maskAccount(labelled[1]);
  }

  const masked = text.match(
    /(?<![\d*])(?:\d{2,6}[- ]?)?\*{2,}(?:[- ]?[\d*]+)*(?![\d*])/
  );

  return masked ? maskAccount(masked[0]) : null;
}

function maskAccount(value) {
  const digits = value.replace(/\D/g, "");

  // Do not retain complete account or card numbers.
  if (!value.includes("*")) {
    return digits.length >= 4
      ? `****${digits.slice(-4)}`
      : null;
  }

  return value;
}

function extractCounterparty(text, source) {
  // Explicitly labelled merchant, sender or recipient.
  const labelled = text.match(
    /(?:가맹점|보낸분|보낸사람|받는분|받는사람|입금자|수취인|merchant|sender|recipient)[ \t]*[:：][ \t]*([^\r\n]+)/i
  );

  if (labelled) {
    return labelled[1].trim();
  }

  // Positional merchant extraction for card messages.
  if (!["Shinhan Card", "Hyundai Card"].includes(source)) {
    return null;
  }

  const lines = text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);

  const last = lines.at(-1);

  if (!last) return null;

  // Reject metadata rather than guessing a merchant.
  if (
    /잔액|누적|한도|승인|취소|APPROVAL|KRW|일시불|고객센터|https?:|balance/i.test(last) ||
    /\d[\d,]*[ \t]*원/.test(last) ||
    /\d{1,2}[./-]\d{1,2}[ \t]+\d{1,2}:\d{2}/.test(last) ||
    /^[\d* -]+$/.test(last)
  ) {
    return null;
  }

  return last;
}

function detectDirection(kind) {
  switch (kind) {
    case "deposit":
    case "refund":
      return "incoming";

    case "payment":
    case "withdrawal":
      return "outgoing";

    default:
      return "unknown";
  }
}

export function parseNotification({
  source,
  text,
  eventId,
  receivedAt = new Date().toISOString()
}) {
  if (
    typeof source !== "string" ||
    !source.trim() ||
    typeof text !== "string" ||
    !text.trim() ||
    typeof eventId !== "string" ||
    !eventId.trim()
  ) {
    throw new Error("Invalid notification input");
  }

  const received = new Date(receivedAt);

  if (Number.isNaN(received.getTime())) {
    throw new Error("Invalid notification receipt time");
  }

  text = text.normalize("NFKC").trim();
  receivedAt = received.toISOString();

  const normalizedSource = normalizeSource(source);
  const kind = detectType(text);
  const amount = extractAmount(text);
  const timestamp = extractTimestamp(text, receivedAt);
  const accountId = extractAccount(text);

  const counterparty = extractCounterparty(
    text,
    normalizedSource
  );

  const direction = detectDirection(kind);

  const merchant = ["payment", "refund"].includes(kind)
    ? counterparty
    : null;

  const reviewReasons = [];

  if (!normalizedSource)
    reviewReasons.push("unknown_source");

  if (amount === null)
    reviewReasons.push("missing_or_ambiguous_amount");

  if (direction === "unknown")
    reviewReasons.push("unknown_direction");

  if (!timestamp.occurredAt)
    reviewReasons.push("missing_transaction_time");

  if (!counterparty)
    reviewReasons.push("missing_counterparty");

  if (!accountId)
    reviewReasons.push("missing_account");

  // Flag timestamps more than five minutes in the future.
  if (
    timestamp.occurredAt &&
    new Date(timestamp.occurredAt).getTime() >
      received.getTime() + 5 * 60 * 1000
  ) {
    reviewReasons.push("future_transaction_time");
  }

  // These must be reconciled before ledger posting.
  if (["refund", "transfer", "topup"].includes(kind))
    reviewReasons.push("requires_reconciliation");

  return {
    schemaVersion: 2,
    eventId: eventId.trim(),
    source: normalizedSource || source.trim(),
    accountId,
    amount,
    currency: "KRW",
    direction,
    kind,
    occurredAt: timestamp.occurredAt,
    timePrecision: timestamp.timePrecision,
    receivedAt,
    merchant,
    counterparty,

    fromAccount:
      direction === "outgoing" ? accountId : null,

    toAccount:
      direction === "incoming" ? accountId : null,

    status: reviewReasons.length ? "review" : "parsed",
    reviewReasons
  };
}
