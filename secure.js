// The cloud build embeds the pinned TweetNaCl distribution for offline Scriptable use.
const senderLibrary = /*LIBRARY*/null;

function sealAlertV2(text, recipient) {
    const input = JSON.parse(text);

    if (
        !input ||
        typeof input.source !== "string" ||
        typeof input.text !== "string" ||
        typeof input.eventId !== "string" ||
        !input.eventId
    ) {
        throw Error("Invalid notification input");
    }

    const event = parseNotification({
        source: input.source,
        text: input.text,
        eventId: input.eventId,
        receivedAt: input.receivedAt ||
            new Date().toISOString()
    });

    if (event.reviewReasons.includes("non_posted_transaction")) return "SKIP";

    const message = new TextEncoder().encode(
        JSON.stringify({
            event,
            time: Date.now()
        })
    );

    if (message.length > 1024) {
        throw Error("Transaction payload too large");
    }

    const padded = new Uint8Array(1024);
    padded.set(message);

    const key = Uint8Array.from(
        atob(recipient),
        c => c.charCodeAt(0)
    );

    if (key.length !== 32) {
        throw Error("Invalid receiver public key");
    }

    const pair = nacl.box.keyPair();
    const nonce = nacl.randomBytes(24);

    const cipher = nacl.box(
        padded,
        nonce,
        key,
        pair.secretKey
    );

    return "BP2" + btoa(
        String.fromCharCode(
            ...pair.publicKey,
            ...nonce,
            ...cipher
        )
    );
}

function sealAlert(text,recipient) {
    const parts=text.trim().split(/\r?\n/).map(s=>s.trim());
    if(parts.length<2 || parts.length>3) throw Error("Expected bank, amount and optional type on separate lines");
    const input={source:parts[0],amount:parts[1]};
    if(parts[2]) input.type=parts[2];
    if(!clean(input)) throw Error("Check bank, KRW amount and transaction keyword");
    const message=new TextEncoder().encode(JSON.stringify({input,time:Date.now()}));
    if(message.length>256) throw Error("Alert too long");
    const padded=new Uint8Array(256);
    padded.set(message);
    const pair=nacl.box.keyPair(), nonce=nacl.randomBytes(24);
    const key=Uint8Array.from(atob(recipient),c=>c.charCodeAt(0));
    const cipher=nacl.box(padded,nonce,key,pair.secretKey);
    return "BP1"+btoa(String.fromCharCode(...pair.publicKey,...nonce,...cipher));
}
function makeSender(publicKey){
    const source=senderLibrary+"\n"+alertRules+"\n"+sealAlert.toString();
    return `// Budget Planner — offline sender, contains only a public key
const text=args.shortcutParameter;
if(typeof text!=="string") throw Error("Pass Text from Shortcuts");
const page=new WebView();
await page.loadHTML("<html><body></body></html>");
const code=${JSON.stringify(source)}+"\\nsealAlert("+JSON.stringify(text)+",'${publicKey}')";
const result=await page.evaluateJavaScript(code);
if(typeof result!=="string" || result.length!==443 || !result.startsWith("BP1")) throw Error("Encryption failed");
Script.setShortcutOutput(result);
Script.complete();`;
}

function makeSenderV2(publicKey) {
    if (
        typeof senderLibrary !== "string" ||
        typeof parserRules !== "string"
    ) {
        throw Error("Sender library unavailable");
    }

    if (decode(publicKey).length !== 32) {
        throw Error("Invalid public key");
    }

    const source =
        senderLibrary + "\n" +
        parserRules + "\n" +
        sealAlertV2.toString();

    return `// Budget Planner BP2
// Offline notification parser and encrypted sender.
// Contains only the receiver public key.

const parameter = args.shortcutParameter;

if (!parameter) {
    throw Error("Missing notification input");
}

const input = typeof parameter === "string"
    ? JSON.parse(parameter)
    : parameter;

if (
    !input ||
    typeof input.source !== "string" ||
    !input.source.trim() ||
    typeof input.text !== "string" ||
    !input.text.trim()
) {
    throw Error("Invalid notification fields");
}

const notificationText = input.text.normalize("NFKC");

const securityPattern =
    /OTP|인증번호|인증코드|비밀번호|verification code|security code|one.time password|authentication code/i;

const failedPattern =
    /승인거절|결제실패|거래실패|이체실패|출금실패|declined|payment failed|transaction failed/i;

const transactionPattern =
    /입금|급여|출금|결제|승인|사용금액|환불|취소|이체|송금|충전|교통비|승차|하차|deposit|salary|withdrawal|payment|purchase|approval|approved|refund|transfer|credited|debited|reversal|top.?up|transit/i;

if (
    securityPattern.test(notificationText) ||
    /OTP|인증번호|인증코드|비밀번호|verificationcode|securitycode|onetimepassword|authenticationcode/i.test(
        notificationText.replace(/[\\s\\u200B-\\u200D\\uFEFF]+/g, "")
    ) ||
    failedPattern.test(notificationText) ||
    /환율동향|주간환율전망|\\(광고\\)/.test(notificationText) ||
    (!transactionPattern.test(notificationText) &&
        !(/^(?:Apple )?Wallet$/i.test(input.source.trim()) && /₩\\s*\\d/.test(notificationText)))
) {
    Script.setShortcutOutput("SKIP");
    Script.complete();
    return;
}

const receivedAt =
    input.receivedAt || new Date().toISOString();

if (!Number.isFinite(Date.parse(receivedAt))) {
    throw Error("Invalid receipt timestamp");
}

if (
    input.eventId !== undefined &&
    (
        typeof input.eventId !== "string" ||
        !/^[A-Za-z0-9_-]{1,80}$/.test(input.eventId)
    )
) {
    throw Error("Invalid event ID");
}

const payload = {
    source: input.source.trim(),
    text: input.text,
    eventId: input.eventId || null,
    receivedAt: new Date(receivedAt).toISOString()
};

const page = new WebView();

await page.loadHTML("<html><body></body></html>");

const library = ${JSON.stringify(source)};
const recipient = ${JSON.stringify(publicKey)};

const code =
    library +
    "\\n(function() {" +
    "const input = " + JSON.stringify(payload) + ";" +
    "if (!input.eventId) {" +
    "input.eventId = Array.from(nacl.randomBytes(16)," +
    "b => b.toString(16).padStart(2,'0')).join('');" +
    "}" +
    "return sealAlertV2(JSON.stringify(input)," +
    JSON.stringify(recipient) + ");" +
    "})()";

const result = await page.evaluateJavaScript(code);

if (result === "SKIP") {
    Script.setShortcutOutput(result);
    Script.complete();
    return;
}

if (
    typeof result !== "string" ||
    result.length !== 1467 ||
    !result.startsWith("BP2")
) {
    throw Error("BP2 encryption failed");
}

Script.setShortcutOutput(result);
Script.complete();
`;
}
function unsealAlertV2(row, secret, rule) {
    if (
        typeof row.sealed !== "string" ||
        !/^BP2[A-Za-z0-9+/]{1462}==$/.test(row.sealed)
    ) {
        throw Error("Invalid BP2 packet");
    }

    const packet = decode(row.sealed.slice(3));

    if (packet.length !== 1096) {
        throw Error("Invalid packet length");
    }

    const key = decode(secret);

    if (key.length !== 32) {
        throw Error("Invalid receiver key");
    }

    const plain = nacl.box.open(
        packet.slice(56),
        packet.slice(32, 56),
        packet.slice(0, 32),
        key
    );

    if (!plain) {
        throw Error("Decryption failed");
    }

    const { event, time } = JSON.parse(
        new TextDecoder("utf-8", { fatal: true })
            .decode(plain)
            .replace(/\0+$/, "")
    );

    if (
        !Number.isSafeInteger(time) ||
        Math.abs(Date.now() - time) > 25 * 3600000
    ) {
        throw Error("Expired or invalid alert");
    }

    if (
        !event ||
        event.schemaVersion !== 2 ||
        typeof event.eventId !== "string" ||
        !/^[a-zA-Z0-9_-]{1,80}$/.test(event.eventId) ||
        typeof event.source !== "string" ||
        !["parsed", "review"].includes(event.status) ||
        event.currency !== "KRW"
    ) {
        throw Error("Invalid transaction metadata");
    }

    const validAmount =
        Number.isSafeInteger(event.amount) &&
        event.amount > 0 &&
        event.amount <= 999999999999;

    const validDirection = [
        "incoming",
        "outgoing"
    ].includes(event.direction);

    const occurredAt = Date.parse(event.occurredAt);
    const receivedAt = Date.parse(event.receivedAt);

    if (!Number.isFinite(receivedAt)) {
        throw Error("Invalid receipt timestamp");
    }

    const timestamp = Number.isFinite(occurredAt)
        ? occurredAt
        : receivedAt;

    const date = new Date(
        timestamp + 9 * 3600000
    ).toISOString().slice(0, 10);

    let category = "Expenses";

    if (event.kind === "refund") {
        category = "Refund";
    } else if (
        ["transfer", "topup"].includes(event.kind)
    ) {
        category = "Transfer";
    } else if (event.direction === "incoming") {
        category = "Income";
    } else if (
        event.kind === "travel" ||
        event.source === "T-money"
    ) {
        category = "Travel";
    }

    const reviewReasons = Array.isArray(event.reviewReasons)
        ? event.reviewReasons.filter(
            reason => typeof reason === "string"
        )
        : [];

    if (!validAmount) {
        reviewReasons.push("invalid_amount");
    }

    if (!validDirection) {
        reviewReasons.push("unknown_direction");
    }

    const item = {
        ...event,
        id: row.id,
        date,
        category,
        encrypted: true,
        encryptionVersion: 2,
        status: reviewReasons.length
            ? "review"
            : event.status,
        reviewReasons: [...new Set(reviewReasons)]
    };

    return {
        ...item,
        rentCandidate: rentMatch(item, rule)
    };
}

function unsealAlert(row,secret,rule){
    if (row.sealed?.startsWith("BP2")) {
    return unsealAlertV2(row, secret, rule);
    }
    const packet=decode(row.sealed.slice(3));
    if(!row.sealed.startsWith("BP1") || packet.length!==328) throw Error();
    const plain=nacl.box.open(packet.slice(56),packet.slice(32,56),packet.slice(0,32),decode(secret));
    if(!plain) throw Error();
    const {input,time}=JSON.parse(new TextDecoder().decode(plain).replace(/\0+$/,""));
    const item=clean(input);
    if(!item || !Number.isSafeInteger(time) || Math.abs(Date.now()-time)>25*3600000) throw Error();
    item.date=new Date(time+9*3600000).toISOString().slice(0,10);
    return {...item,id:row.id,encrypted:true,rentCandidate:rentMatch(item,rule)};
}
function setupEncryption(required,verified,locked){
    const el=id=>document.getElementById(id);
    el("encryptionSetup").hidden=false;
    el("secureState").textContent=(required?"Encrypted submissions required.":"Older shortcuts are still accepted.")+
        (locked?" Some alerts could not be opened. Use the original device and profile.":"");
    el("requireEncryption").hidden=required || !verified;
    el("prepareKey").hidden=!!activeProfile.receiver;
    el("copySender").hidden=!activeProfile.receiver;
    el("prepareKey").onclick=()=>runInbox(async()=>{
        const profile=activeProfile;
        if(!profile || profile.receiver) return;
        profile.receiver=base64(nacl.box.keyPair().secretKey);
        if(await save()===false){delete profile.receiver;return;}
        if(activeProfile===profile) setupEncryption(required,verified,locked);
    });
    el("copySender").onclick=async()=>{
        const key=nacl.box.keyPair.fromSecretKey(decode(activeProfile.receiver)).publicKey;
        try {
            await navigator.clipboard.writeText(makeSenderV2(base64(key)));
            el("setupInfo").textContent="BP2 sender copied. Paste into Scriptable as Budget Seal. Pass source and text as JSON. eventId and receivedAt are optional. Send only the encrypted output as sealed.";
        } catch {el("setupInfo").textContent="Allow clipboard access and try again.";}
    };
    el("requireEncryption").onclick=()=>runInbox(async()=>{
        if(!verified || !confirm("Block older shortcuts permanently? Update every sender first. Existing alerts stay available.")) return;
        await inboxRequest("requireEncrypted");
        await loadCapture();
    });
}



