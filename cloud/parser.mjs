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

    return Object.hasOwn(SOURCE_ALIASES, key) ? SOURCE_ALIASES[key] : "Unknown";
}

function detectType(text, bank) {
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
        (bank === "T-money" && /교통비/.test(text) && !/이체|송금|transfer/i.test(text)) ||
        /승차|하차|교통요금|transit fare|bus fare/i.test(text)
    ) {
        return "travel";
    }

    if (
        /승인|결제|approval|approved|payment|purchase/i.test(text)
    ) {
        return "payment";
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
    const number = "(?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)";
    const foreign = /\b(?:USD|EUR|JPY|CNY|GBP|AUD|CAD|HKD|SGD|THB|VND|NPR|INR)\b|[$€¥£]|달러|엔화|유로/i.test(text);
    if (foreign) return { amount: null, ambiguous: false, foreign: true };
    const balance = new RegExp("(?:잔액|잔고|누적|한도|balance|available|total spending)[ \\t:：]*(?:KRW[ \\t]*|₩[ \\t]*)?" + number + "(?![0-9,.])[ \\t]*(?:원|KRW)?", "gi");
    const cleaned = text.replace(balance, " ");
    const values = [];
    const add = value => values.push(Number(value.replaceAll(",", "")));
    const explicit = new RegExp("(?:\\bKRW[ \\t]*|₩[ \\t]*)(" + number + ")(?![0-9,./:-])|(?<![0-9,./:+-])(" + number + ")[ \\t]*원", "gi");
    for (const m of cleaned.matchAll(explicit)) add(m[1] || m[2]);
    if (source === "KB") {
        const bare = new RegExp("(?:스마트폰출금|스마트폰입금|출금|입금|이체|송금|환불|승인|결제)[ \\t:：]*(" + number + ")(?![0-9,./:-])", "g");
        for (const m of cleaned.matchAll(bare)) add(m[1]);
    }
    const unique = [...new Set(values)];
    const invalid = unique.some(v => !Number.isSafeInteger(v) || v <= 0 || v > 999999999999);
    return { amount: !invalid && unique.length === 1 ? unique[0] : null, ambiguous: unique.length > 1, foreign: false };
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

        const normalized = cleaned.replace(/[xX]/g, "*");
        if (digits.length > 10 || (normalized.match(/[*•●]/g) || []).length < 2) return null;
        return normalized.slice(0, 80);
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

    const accounts = [...new Set(masked.filter(candidate => /[*•●xX]/.test(candidate)).map(maskAccount).filter(Boolean))];
    return accounts.length === 1 ? accounts[0] : null;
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
        /[0-9*•●-]{4,30}[ \t]+(.+?)[ \t]+(?:스마트폰출금|스마트폰입금|전자금융입금|FBS출금|출금|입금|이체|송금)[ \t]*[0-9]/i
    );

    return match ? cleanParty(match[1]) : null;
}
function extractParties(text, source, kind) {
    let sender = labelledValue(
        text,
        "보낸분|보낸사람|입금자|송금인|sender|from"
    );

    const recipient = labelledValue(
        text,
        "받는분|받는사람|수취인|출금처|recipient|to"
    );

    // These formats put the party inline, without a label.
    const sol = ["Shinhan","SOL Global"].includes(source)
        ? text.match(/(?:^|\s)(입금|출금)\s*[\d,]+\s*원\s+([^\n*•●]{1,60}?)\s+\d{3}-[*•●]{2,}-[*•●\d]+(?:\s|$)/)
        : null;
    const kbDebit = source === "KB" && /\bKT\d{4,}\s+FBS출금\s*[\d,]+\s*잔액/i.test(text);
    const inline = sol && !/\d{5}|잔액|인증|비밀번호/.test(sol[2]) ? cleanParty(sol[2]) : null;
    if (!sender && kind === "deposit" && sol?.[1] === "입금" &&
        /^(급여|월급|salary|payroll)$/i.test(inline || "")) sender = inline;
    const shop = kind === "withdrawal" && sol?.[1] === "출금" &&
        /^(?:씨유CU|CU(?:편의점|점|$)|카카오_택시_)/i.test(inline || "") ? inline : null;
    const merchant = labelledValue(
        text,
        "가맹점|사용처|상호|merchant|store"
    ) || shop || (kbDebit && kind === "withdrawal" ? "KT" : null);

    const description = labelledValue(
        text,
        "적요|거래내용|내용|description|counterparty"
    );

    let fallback = inline || (source === "KB" ? extractKBParty(text) : null);
    if (source === "Wallet") {
        fallback = cleanParty(text.match(/(?:^|\n)([^,\n₩]{1,60})(?:,[^\n₩]*)?\s*₩\s*[\d,]+/)?.[1] || "");
    }
    if (source === "KakaoTalk" && /신한은행/.test(text)) {
        fallback = cleanParty(text.match(/원\s*\(([^()\n]{1,60})\)/)?.[1] || "");
    }

    const lines = text.split("\n")
        .map(line => line.trim())
        .filter(Boolean);

    for (let i = lines.length - 1; i >= 0 && !fallback; i--) {
        const line = lines[i];

        if (
            /₩|잔액|잔고|누적|한도|balance|available/i.test(line) ||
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
        merchant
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

    const detected = detectType(body, bank);
    const kind = bank === "Wallet" && detected === "unknown" && /₩\s*\d/.test(body)
        ? "payment" : detected;
    const direction = detectDirection(kind, body);

    const { amount, ambiguous, foreign } = extractAmount(body, bank);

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
    const compact = body.normalize("NFKC").replace(/[\s\u200B-\u200D\uFEFF]+/g, "");
    if (/(?:승인|결제|거래|이체|송금|출금|입금|충전)(?:거절|실패|예정|요청|대기)|declined|(?:payment|transaction|transfer|withdrawal)(?:failed|pending|scheduled)|(?:scheduled|pending)(?:payment|transfer|withdrawal)/i.test(compact)) {
        reviewReasons.push("non_posted_transaction");
    }

    if (/미승인|승인취소요청|처리중|거래중지|승인불가|취소예정|보류|실패|거절|예정|pending|declined|failed/i.test(compact)) {
        if (!reviewReasons.includes("non_posted_transaction")) reviewReasons.push("non_posted_transaction");
    }
    if (bank === "Unknown") {
        reviewReasons.push("unknown_source");
    }

    if (foreign) reviewReasons.push("unsupported_currency");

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
