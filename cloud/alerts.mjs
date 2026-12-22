const appNames = new Map([
    ["KB스타뱅킹","KB"], ["현대카드","Hyundai Card"],
    ["MobileTmoney","T-money"], ["모바일티머니","T-money"]
]);
const types = new Map();
for (const [kind,words] of Object.entries({
    deposit:"입금 급여 deposit salary credited",
    withdrawal:"출금 withdrawal debited",
    payment:"결제 승인 사용금액 payment purchase",
    refund:"환불 승인취소 결제취소 refund refunded",
    transfer:"이체 송금 transfer",
    travel:"교통비 승차 하차 travel transit",
    review:"충전 topup"
})) for (const word of words.split(" ")) types.set(word,kind);
export function clean(input){
    const {amount,eventId}=input;
    if(typeof input.source!=="string") return null;
    const name=input.source.trim().normalize("NFC");
    const source=appNames.get(name) ?? name;
    if(Object.keys(input).some(k=>!["source","amount","eventId","type"].includes(k))) return null;
    const kind=input.type===undefined ? "legacy" : typeof input.type==="string" && types.get(input.type.trim().toLowerCase());
    if(!kind) return null;
    if(!["Shinhan","SOL Global","KB","Hyundai Card","T-money","Wallet","KakaoTalk"].includes(source)) return null;
    if(eventId!==undefined && (typeof eventId!=="string" || !/^[a-z0-9_-]{1,80}$/i.test(eventId))) return null;
    if(typeof amount!=="string" && !Number.isSafeInteger(amount)) return null;
    const m=String(amount).trim().match(/^([1-9]\d{0,11}|[1-9]\d{0,2}(?:,\d{3}){1,3})\s*원?$/u);
    if(!m) return null;
    const category = kind==="deposit" ? "Income" : kind==="refund" ? "Refund" :
        kind==="transfer" || kind==="review" ? "Transfer" :
        kind==="travel" || (source==="T-money" && kind==="payment") ? "Travel" : "Expenses";
    return {source,kind,amount:Number(m[1].replaceAll(",","")),merchant:"",category,
        date:new Date(Date.now()+9*3600000).toISOString().slice(0,10)};
}

// Private account configuration. Only authenticated inbox reads see the rule.
export function rentMatch(item,rule){
    if(!rule || item.kind!=="transfer" || item.amount!==rule.amount) return false;
    const bank=item.source==="SOL Global"?"Shinhan":item.source;
    return bank===rule.bank && Math.abs(Number(item.date.slice(8,10))-rule.day)<=rule.window;
}
