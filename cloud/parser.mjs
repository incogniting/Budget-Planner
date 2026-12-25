
const SOURCE_ALIASES = {
    "sol global": "SOL Global",
    "신한 sol": "SOL Global",
    "신한은행": "Shinhan",
    "shinhan": "Shinhan",
    "shinhan card": "Shinhan Card",
    "신한카드": "Shinhan Card",
    "1544-7200": "Shinhan Card",
    "kb": "KB",
    "kb스타뱅킹": "KB",
    "국민은행": "KB",
    "hyundai card": "Hyundai Card",
    "현대카드": "Hyundai Card",
    "mobiletmoney": "T-money",
    "모바일티머니": "T-money",
    "티머니": "T-money",
    "t-money": "T-money",
    "wallet": "Wallet",
    "apple wallet": "Wallet",
    "kakaotalk": "KakaoTalk",
    "카카오톡": "KakaoTalk"
};

function normalizeText(value) {
    return String(value ?? "")
        .normalize("NFKC")
        .replace(/\r\n?/g, "\n")
        .replace(/[\u200B-\u200D\uFEFF]/g, "")
        .trim();
}

function normalizeSource(value) {
    const key = normalizeText(value).toLowerCase();

    return SOURCE_ALIASES[key] || "Unknown";
}

function detectType(text) {
    if (
        /승인취소|승인\s*취소|결제취소|환불|refund|reversal|cancelled|canceled/i.test(text)
    ) {
        return "refund";
    }

    if (
        /충전|top[\s-]?up|recharge/i.test(text)
    ) {
        return "topup";
    }

    if (
        /입금|deposit|credited|received money/i.test(text)
    ) {
        return "deposit";
    }

    if (
        /출금|withdrawal|withdrawn|debited/i.test(text)
    ) {
        return "withdrawal";
    }

    if (
        /승인|결제|approval|approved|payment|purchase/i.test(text)
    ) {
        return "payment";
    }

    if (
        /승차|하차|교통요금|transit fare|bus fare/i.test(text)
    ) {
        return "travel";
    }

    if (
        /이체|송금|transfer|remittance/i.test(text)
    ) {
        return "transfer";
    }

    return "unknown";
}

function detectDirection(kind, text) {
    if (kind === "deposit" || kind === "refund") {
        return "incoming";
    }

    if (
        ["withdrawal", "payment", "travel"].includes(kind)
    ) {
        return "outgoing";
    }

    if (kind === "transfer") {
        if (/받은|받기|수신|received/i.test(text)) {
            return "incoming";
        }

        if (/보낸|보내기|송금완료|sent/i.test(text)) {
            return "outgoing";
        }
    }

    return "unknown";
}

function extractAmount(text, source) {
    const numberPattern =
        "(?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)";

    const balancePattern = new RegExp(
        "(?:잔액|잔고|누적|한도|balance|available|total spending)" +
        "[ \\t:：]*(?:KRW[ \\t]*)?" +
        numberPattern +
        "(?![0-9,.])[ \\t]*(?:원|KRW)?",
        "gi"
    );

    const cleaned = text.replace(balancePattern, " ");

    const values = [];

    function add(value) {
        const number = Number(value.replaceAll(",", ""));

        if (
            Number.isSafeInteger(number) &&
            number > 0 &&
            number <= 999999999999
        ) {
            values.push(number);
        }
    }

    const currencyPattern = new RegExp(
        "(?:KRW[ \\t]*(" + numberPattern +
        ")(?![0-9,.])|" +
        "(?<![0-9,.])(" + numberPattern +
        ")[ \\t]*원)",
        "gi"
    );

    for (const match of cleaned.matchAll(currencyPattern)) {
        add(match[1] || match[2]);
    }

    if (source === "KB") {
        const kbPattern = new RegExp(
            "(?:스마트폰출금|스마트폰입금|출금|입금|" +
            "이체|송금|환불|승인|결제)" +
            "[ \\t:：]*(" + numberPattern +
            ")(?![0-9,./:-])",
            "g"
        );

        for (const match of cleaned.matchAll(kbPattern)) {
            add(match[1]);
        }
    }

    const unique = [...new Set(values)];

    return {
        amount: unique.length === 1 ? unique[0] : null,
        ambiguous: unique.length > 1
    };
}
function makeKoreanTimestamp(
    year,
    month,
    day,
    hour,
    minute,
    second = 0
) {
    const values = [
        year, month, day, hour, minute, second
    ].map(Number);

    const [y, m, d, h, min, s] = values;

    const local = new Date(
        Date.UTC(y, m - 1, d, h, min, s)
    );

    if (
        local.getUTCFullYear() !== y ||
        local.getUTCMonth() !== m - 1 ||
        local.getUTCDate() !== d ||
        local.getUTCHours() !== h ||
        local.getUTCMinutes() !== min ||
        local.getUTCSeconds() !== s
    ) {
        return null;
    }

    return new Date(
        local.getTime() - 9 * 3600000
    ).toISOString();
}

function extractTimestamp(text, receivedAt) {
    const full = text.match(
        /(\d{4})[./-](\d{1,2})[./-](\d{1,2})[ \t]+(\d{1,2}):(\d{2})(?::(\d{2}))?/
    );

    if (full) {
        return {
            occurredAt: makeKoreanTimestamp(
                full[1], full[2], full[3],
                full[4], full[5], full[6] || 0
            ),
            timePrecision: full[6] ? "second" : "minute"
        };
    }

    const short = text.match(
        /(?:^|[^\d./-])(\d{1,2})[./-](\d{1,2})[ \t]+(\d{1,2}):(\d{2})(?::(\d{2}))?/
    );

    if (short) {
        const receipt = new Date(receivedAt);

        const korea = new Date(
            receipt.getTime() + 9 * 3600000
        );

        const year = korea.getUTCFullYear();

        const candidates = [
            year - 1,
            year,
            year + 1
        ].map(y => makeKoreanTimestamp(
            y, short[1], short[2],
            short[3], short[4], short[5] || 0
        )).filter(Boolean);

        candidates.sort((a, b) =>
            Math.abs(Date.parse(a) - receipt.getTime()) -
            Math.abs(Date.parse(b) - receipt.getTime())
        );

        return {
            occurredAt: candidates[0] || null,
            timePrecision: short[5] ? "second" : "minute"
        };
    }

    return {
        occurredAt: null,
        timePrecision: "unknown"
    };
}

function maskAccount(value) {
    const cleaned = normalizeText(value);

    if (!cleaned) return null;

    const digits = cleaned.replace(/\D/g, "");
    const masked = /[*•●xX]/.test(cleaned);

    if (masked) {
        if (digits.length < 3) return null;

        return cleaned.slice(0, 80);
    }

    if (digits.length < 4) return null;

    return "****" + digits.slice(-4);
}
function extractAccount(text) {
    const labelled = text.match(
        /(?:계좌번호|계좌|카드번호|account(?: number)?|card number)[ \t:：]*([0-9*•●xX-]{4,30})/i
    );

    if (labelled) {
        return maskAccount(labelled[1]);
    }

    const masked = text.match(
        /[0-9*•●xX-]{4,30}/g
    ) || [];

    for (const candidate of masked) {
        if (/[*•●xX]/.test(candidate)) {
            const account = maskAccount(candidate);

            if (account) return account;
        }
    }

    return null;
}

function cleanParty(value) {
    const result = normalizeText(value)
        .replace(/^[\s:：-]+/, "")
        .trim();

    if (!result || result.length > 200) {
        return null;
    }

    if (
        /^(?:입금|출금|승인|결제|approval|payment|일시불|잔액|balance)$/i.test(result)
    ) {
        return null;
    }

    return result;
}

function labelledValue(text, labels) {
    const pattern = new RegExp(
        "(?:^|\\n)[ \\t]*(?:" +
        labels +
        ")[ \\t]*[:：][ \\t]*([^\\n]+)",
        "i"
    );

    const match = text.match(pattern);

    return match ? cleanParty(match[1]) : null;
}

function extractKBParty(text) {
    const match = text.match(
        /[0-9*•●-]{4,30}[ \t]+(.+?)[ \t]+(?:스마트폰출금|스마트폰입금|출금|입금|이체|송금)[ \t]*[0-9]/i
    );

    return match ? cleanParty(match[1]) : null;
}
function extractParties(text, source, kind) {
    const sender = labelledValue(
        text,
        "보낸분|보낸사람|입금자|송금인|sender|from"
    );

    const recipient = labelledValue(
        text,
        "받는분|받는사람|수취인|출금처|recipient|to"
    );

    const merchant = labelledValue(
        text,
        "가맹점|사용처|상호|merchant|store"
    );

    const description = labelledValue(
        text,
        "적요|거래내용|내용|description|counterparty"
    );

    let fallback = source === "KB" ? extractKBParty(text) : null;

    const lines = text.split("\n")
        .map(line => line.trim())
        .filter(Boolean);

    for (let i = lines.length - 1; i >= 0 && !fallback; i--) {
        const line = lines[i];

        if (
            /잔액|잔고|누적|한도|balance|available/i.test(line) ||
            /KRW|[0-9,]+\s*원/i.test(line) ||
            /\d{1,2}:\d{2}/.test(line) ||
            /승인|입금|출금|결제|일시불|approval/i.test(line) ||
            /계좌|카드번호|account number/i.test(line) ||
            /[*•●]/.test(line) ||
            /^\[.*\]$/.test(line) ||
            normalizeSource(line) !== "Unknown" ||
            /^\d+$/.test(line)
        ) {
            continue;
        }

        fallback = cleanParty(line);

        if (fallback) break;
    }

    let counterparty = null;

    if (kind === "deposit") {
        counterparty = sender || description || fallback;
    } else if (kind === "withdrawal") {
        counterparty = recipient || merchant ||
            description || fallback;
    } else {
        counterparty = merchant || recipient ||
            sender || description || fallback;
    }

    return {
        sender,
        recipient,
        counterparty,
        merchant: ["payment", "refund", "travel"].includes(kind)
            ? merchant || fallback
            : merchant
    };
}

function extractReference(text) {
    const match = text.match(
        /(?:승인번호|거래번호|reference|approval number|transaction id)[ \t:：]*([A-Za-z0-9_-]{4,80})/i
    );

    return match ? match[1] : null;
}

export function parseNotification({
    source,
    text,
    eventId,
    receivedAt = new Date().toISOString()
}) {
    const body = normalizeText(text);
    const bank = normalizeSource(source);

    const receiptTime = new Date(receivedAt);

    if (!Number.isFinite(receiptTime.getTime())) {
        throw Error("Invalid receipt timestamp");
    }

    const receipt = receiptTime.toISOString();

    if (
        typeof eventId !== "string" ||
        !/^[A-Za-z0-9_-]{1,80}$/.test(eventId)
    ) {
        throw Error("Invalid event ID");
    }

    const kind = detectType(body);
    const direction = detectDirection(kind, body);

    const { amount, ambiguous } = extractAmount(body, bank);

    const {
        occurredAt,
        timePrecision
    } = extractTimestamp(body, receipt);

    const accountId = extractAccount(body);

    const parties = extractParties(
        body, bank, kind
    );

    const reference = extractReference(body);

    const reviewReasons = [];

    if (bank === "Unknown") {
        reviewReasons.push("unknown_source");
    }

    if (amount === null) {
        reviewReasons.push(
            ambiguous ? "ambiguous_amount" : "missing_amount"
        );
    }

    if (direction === "unknown") {
        reviewReasons.push("unknown_direction");
    }

    if (!occurredAt) {
        reviewReasons.push("missing_timestamp");
    }

    if (
        occurredAt &&
        Date.parse(occurredAt) >
        receiptTime.getTime() + 300000
    ) {
        reviewReasons.push("future_timestamp");
    }

    if (!parties.counterparty) {
        reviewReasons.push("missing_counterparty");
    }

    if (!accountId) {
        reviewReasons.push("missing_account");
    }

    if (
        ["refund", "transfer", "topup"].includes(kind)
    ) {
        reviewReasons.push("requires_reconciliation");
    }

    if (
        parties.counterparty &&
        !parties.sender &&
        !parties.recipient &&
        !parties.merchant
    ) {
        reviewReasons.push("unverified_counterparty");
    }

    return {
        schemaVersion: 2,
        eventId,
        source: bank,
        accountId,
        amount,
        currency: "KRW",
        direction,
        kind,
        occurredAt,
        timePrecision,
        receivedAt: receipt,
        merchant: parties.merchant,
        counterparty: parties.counterparty,

        fromAccount:
            direction === "outgoing"
                ? accountId
                : null,

        toAccount:
            direction === "incoming"
                ? accountId
                : null,

        reference,
        referenceNamespace: reference ? bank : null,

        status: reviewReasons.length
            ? "review"
            : "parsed",

        reviewReasons
    };
}

