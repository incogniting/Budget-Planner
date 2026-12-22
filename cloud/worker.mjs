import {clean,rentMatch} from "./alerts.mjs";
export {clean,rentMatch};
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

export class Inbox {
    constructor(ctx,env){
        this.rent=env.BP_RENT_RULE ? JSON.parse(env.BP_RENT_RULE) : null;
        this.store=ctx.storage;
        this.sql=ctx.storage.sql;
        this.sql.exec("CREATE TABLE IF NOT EXISTS secure_mode(flag INTEGER PRIMARY KEY)");
        this.key=crypto.subtle.importKey("raw",bytes(env.BP_KEY),"AES-GCM",false,["encrypt","decrypt"]);
        this.sql.exec("CREATE TABLE IF NOT EXISTS q(id TEXT PRIMARY KEY, expiry INTEGER, payload BLOB)");
    }
    required(){ return this.sql.exec("SELECT flag FROM secure_mode").toArray().length>0; }
    async alarm(){
        this.sql.exec("DELETE FROM q WHERE expiry<=?",Date.now());
        const next=this.sql.exec("SELECT min(expiry) AS time FROM q").one().time;
        if(next) await this.store.setAlarm(next);
    }
    async fetch(request){
        const input=await request.json();
        const now=Date.now();
        if(new URL(request.url).pathname==="/review"){
            if(input.action==="requireEncrypted"){
                this.sql.exec("INSERT OR IGNORE INTO secure_mode VALUES(1)");
                return json({required:true});
            }
            if(input.action==="ack" && typeof input.id==="string" && /^[a-f0-9]{64}$/.test(input.id)){
                this.sql.exec("UPDATE q SET payload=NULL WHERE id=?",input.id);
                return json({ok:true});
            }
            if(input.action!=="list") return fail(403);
            const items=[];
            for(const {id,payload} of this.sql.exec("SELECT id,payload FROM q WHERE payload IS NOT NULL AND expiry>? ORDER BY rowid LIMIT 50",now).toArray()){
                const body=await crypto.subtle.decrypt({name:"AES-GCM",iv:payload.slice(0,12),additionalData:enc.encode(id)},await this.key,payload.slice(12));
                const item=JSON.parse(new TextDecoder().decode(body));
                if(item.sealed && input.version!==2) return fail(409);
                items.push(item.sealed ? {id,sealed:item.sealed} : {id,...item,rentCandidate:rentMatch(item,this.rent)});
            }
            return json({items,rentRule:this.rent,required:this.required()});
        }
        const sealed=Object.keys(input).length===1 && typeof input.sealed==="string" &&
            /^BP1[+a-zA-Z0-9/]{438}==$/.test(input.sealed);
        if(!sealed && this.required()) return fail(422);
        const item=sealed ? {sealed:input.sealed} : clean(input);
        if(!item) return fail(422);
        const id=hex(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(sealed ? input.sealed : item.source+":"+(input.eventId??crypto.randomUUID())))));
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const body=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc.encode(id)},await this.key,enc.encode(JSON.stringify(item)));
        if(!await this.store.getAlarm()) await this.store.setAlarm(now+ttl);
        if(!sealed && this.required()) return fail(422);
        if(this.sql.exec("SELECT count(*) AS n FROM q").one().n>=500) return fail(429);
        const result=this.sql.exec("INSERT OR IGNORE INTO q VALUES (?,?,?)",id,now+ttl,new Uint8Array([...iv,...new Uint8Array(body)]).buffer);
        return json({queued:true,duplicate:result.rowsWritten===0});
    }
}
