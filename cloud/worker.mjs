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
        if(url.pathname==="/vault"){
            if(request.method!=="POST" || url.search) return fail(405);
            if(request.headers.has("Origin") && request.headers.get("Origin")!==url.origin) return fail(403);
            if(!/^application\/json(?:;|$)/i.test(request.headers.get("Content-Type")||"")) return fail(415);
            const len=Number(request.headers.get("Content-Length"));
            if(!(len>0 && len<=1500000)) return fail(413);
            const auth=request.headers.get("Authorization")||"";
            if(!/^Bearer [a-f0-9]{64}$/.test(auth)) return fail(401);
            const owner=request.headers.get("X-Inbox-Read")||"";
            const allowed=/^[a-f0-9]{64}$/.test(owner) && /^[a-f0-9]{64}$/.test(env.BP_READ) &&
                crypto.subtle.timingSafeEqual(enc.encode(owner),enc.encode(env.BP_READ));
            const verifier=hex(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(auth))));
            let body;
            try { body=await request.json(); } catch { return fail(400); }
            if(!body || !["create","read","write"].includes(body.action)) return fail(400);
            if(body.action==="create" && !allowed) return fail(403);
            return env.QUEUE.getByName("personal").fetch("https://internal/vault",{
                method:"POST",body:JSON.stringify({verifier,body})
            });
        }
        if(url.pathname!=="/inbox.php"){
            if(!["GET","HEAD"].includes(request.method)) return fail(405);
            const page=await env.ASSETS.fetch(request);
            const headers=new Headers(page.headers);
            headers.set("Content-Security-Policy","default-src 'none'; script-src 'self'; script-src-attr 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'");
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
        if(!(len>0 && len<=2048)) return fail(413);        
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
        this.sql.exec("CREATE TABLE IF NOT EXISTS vault(id INTEGER PRIMARY KEY, verifier TEXT, version TEXT, payload TEXT)");
        this.failures=[];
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
    vault({verifier,body}){
        const {action,base,record}=body;
        const row=this.sql.exec("SELECT verifier,version FROM vault WHERE id=1").toArray()[0];
        if(action==="create"){
            if(row) return fail(409);
        } else {
            const now=Date.now();
            this.failures=this.failures.filter(t=>now-t<60000);
            if(this.failures.length>=15) return fail(429);
            if(!row || !crypto.subtle.timingSafeEqual(enc.encode(verifier),enc.encode(row.verifier))){
                this.failures.push(now);
                return fail(401);
            }
            if(action==="read") return base===row.version ? json({current:true}) :
                json({record:JSON.parse(this.sql.exec("SELECT payload FROM vault WHERE id=1").one().payload)});
            if(base!==row.version) return fail(409);
        }
        if(!record || typeof record.body!=="string" || typeof record.salt!=="string" ||
            typeof record.iv!=="string" || !/^[a-f0-9-]{36}$/.test(record.salt) ||
            !/^[A-Za-z0-9+/]{16}$/.test(record.iv) || record.iv===row?.version ||
            record.body.length<24 || !/^[A-Za-z0-9+/]+=*$/.test(record.body)) return fail(422);
        const {salt,iv,body:ciphertext}=record;
        this.sql.exec("INSERT OR REPLACE INTO vault VALUES(1,?,?,?)",verifier,iv,JSON.stringify({salt,iv,body:ciphertext}));
        return json({current:true});
    }
    async fetch(request){
        const input=await request.json();
        if(new URL(request.url).pathname==="/vault") return this.vault(input);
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
                if (item.sealed) {
                    if (![2, 3].includes(input.version))
                        return fail(409);

                    if (
                        item.sealed.startsWith("BP2") &&
                        input.version !== 3
                    ) return fail(409);
                }
                items.push(item.sealed ? {id,sealed:item.sealed} : {id,...item,rentCandidate:rentMatch(item,this.rent)});
            }
            return json({items,rentRule:this.rent,required:this.required()});
        }
        const sealed =
            Object.keys(input).length === 1 &&
            typeof input.sealed === "string" &&
            (
                /^BP1[A-Za-z0-9+/]{438}==$/.test(input.sealed) ||
                /^BP2[A-Za-z0-9+/]{1462}==$/.test(input.sealed)
            );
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
