const enc = new TextEncoder();
const json = (value,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const fail = status=>json({error:"Request declined"},status);
const hex = bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
const bytes = s=>Uint8Array.from(s.match(/../g),n=>parseInt(n,16));
const ttl = 24*60*60*1000;

export default {
    async fetch(request,env){
        const url=new URL(request.url);
        if(url.protocol!=="https:" && url.hostname!=="localhost" && url.hostname!=="127.0.0.1") return fail(403);
        if(url.pathname!=="/inbox.php"){
            if(!["GET","HEAD"].includes(request.method)) return fail(405);
            const page=await env.ASSETS.fetch(request);
            const headers=new Headers(page.headers);
            headers.set("Content-Security-Policy","default-src 'none'; script-src 'self'; script-src-attr 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'");
            headers.set("X-Content-Type-Options","nosniff");
            headers.set("Referrer-Policy","no-referrer");
            headers.set("Permissions-Policy","camera=(), microphone=(), geolocation=()");
            headers.set("Strict-Transport-Security","max-age=31536000");
            headers.set("Cache-Control","no-store");
            return new Response(page.body,{status:page.status,headers});
        }
        if(request.method!=="POST" || url.search) return fail(405);
        if(!/^application\/json(?:;|$)/i.test(request.headers.get("Content-Type")||"")) return fail(415);
        const secrets=[env.BP_READ,env.BP_WRITE,env.BP_KEY];
        if(new Set(secrets).size!==3 || secrets.some(s=>!s||!/^[a-f0-9]{64}$/.test(s))) return fail(503);
        const auth=request.headers.get("Authorization")||"";
        if(!/^Bearer [a-f0-9]{64}$/.test(auth)) return fail(401);
        const match=key=>crypto.subtle.timingSafeEqual(enc.encode(auth.slice(7)),enc.encode(key));
        const reader=match(env.BP_READ);
        if(!reader && !match(env.BP_WRITE)) return fail(401);
        const len=Number(request.headers.get("Content-Length"));
        if(!(len>0 && len<=1024)) return fail(413);
        let input;
        try{input=await request.json()}catch{return fail(400)}
        if(!input || typeof input!=="object" || Array.isArray(input)) return fail(400);
        try{
            return await env.QUEUE.getByName("personal").fetch("https://internal/"+(reader?"review":"submit"),{
                method:"POST",body:JSON.stringify(input)
            });
        }catch{return fail(503)}
    }
};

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

export class Inbox {
    constructor(ctx,env){
        this.rent=env.BP_RENT_RULE ? JSON.parse(env.BP_RENT_RULE) : null;
        this.store=ctx.storage;
        this.sql=ctx.storage.sql;
        this.key=crypto.subtle.importKey("raw",bytes(env.BP_KEY),"AES-GCM",false,["encrypt","decrypt"]);
        this.sql.exec("CREATE TABLE IF NOT EXISTS q(id TEXT PRIMARY KEY, expiry INTEGER, payload BLOB)");
    }
    async alarm(){
        this.sql.exec("DELETE FROM q WHERE expiry<=?",Date.now());
        const next=this.sql.exec("SELECT min(expiry) AS time FROM q").one().time;
        if(next) await this.store.setAlarm(next);
    }
    async fetch(request){
        const input=await request.json();
        const now=Date.now();
        if(new URL(request.url).pathname==="/review"){
            if(input.action==="ack" && typeof input.id==="string" && /^[a-f0-9]{64}$/.test(input.id)){
                this.sql.exec("UPDATE q SET payload=NULL WHERE id=?",input.id);
                return json({ok:true});
            }
            if(input.action!=="list") return fail(403);
            const items=[];
            for(const {id,payload} of this.sql.exec("SELECT id,payload FROM q WHERE payload IS NOT NULL AND expiry>? ORDER BY rowid LIMIT 50",now).toArray()){
                const body=await crypto.subtle.decrypt({name:"AES-GCM",iv:payload.slice(0,12),additionalData:enc.encode(id)},await this.key,payload.slice(12));
                const item=JSON.parse(new TextDecoder().decode(body));
                items.push({id,...item,rentCandidate:rentMatch(item,this.rent)});
            }
            return json({items,rentRule:this.rent});
        }
        const item=clean(input);
        if(!item) return fail(422);
        const id=hex(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(item.source+":"+(input.eventId??crypto.randomUUID())))));
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const body=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc.encode(id)},await this.key,enc.encode(JSON.stringify(item)));
        if(!await this.store.getAlarm()) await this.store.setAlarm(now+ttl);
        if(this.sql.exec("SELECT count(*) AS n FROM q").one().n>=500) return fail(429);
        const result=this.sql.exec("INSERT OR IGNORE INTO q VALUES (?,?,?)",id,now+ttl,new Uint8Array([...iv,...new Uint8Array(body)]).buffer);
        return json({queued:true,duplicate:result.rowsWritten===0});
    }
}
