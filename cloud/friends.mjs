import personal, {Inbox} from "./worker.mjs";
const utf = new TextEncoder();
const hex = bytes => Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
const digest = async s=>hex(new Uint8Array(await crypto.subtle.digest("SHA-256",utf.encode(s))));
const random = ()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const equal = (a,b)=>crypto.subtle.timingSafeEqual(utf.encode(a),utf.encode(b));
const deny = status=>Response.json({error:"Request declined"},{status,headers:{"Cache-Control":"no-store"}});
const route = /^\/api\/([a-f0-9]{64})\/(vault|inbox\.php)$/;

export default {
    async fetch(request,env) {
        const url=new URL(request.url);
        const match=route.exec(url.pathname);
        if(!match) {
            if(!["HEAD","GET"].includes(request.method) ||
                ["/vault","/inbox.php"].includes(url.pathname)) return deny(404);
            return personal.fetch(request,{ASSETS:env.ASSETS});
        }
        if(url.protocol!=="https:" || url.search || request.method!=="POST" ||
            (request.headers.has("Origin") && request.headers.get("Origin")!==url.origin)) return deny(403);
        if(!/^application\/json(?:;|$)/i.test(request.headers.get("Content-Type")||"")) return deny(415);
        const length=Number(request.headers.get("Content-Length"));
        if(!(length>0 && length<=(match[2]==="vault"?1500000:2048))) return deny(413);
        if(!/^Bearer [a-f0-9]{64}$/.test(request.headers.get("Authorization")||"")) return deny(401);
        const key=request.headers.get("CF-Connecting-IP") || "unknown";
        if(!(await env.REQUEST_LIMIT.limit({key})).success) return deny(429);
        if(match[2]==="vault"){
            let body;
            try { body=await request.clone().json(); } catch { return deny(400); }
            if(body?.action==="create" && !(await env.SIGNUP_LIMIT.limit({key})).success) return deny(429);
        }
        return env.QUEUE.getByName(match[1]).fetch(request);
    }
};

export class FriendInbox extends Inbox {
    constructor(ctx,env){
        const sql=ctx.storage.sql;
        sql.exec("CREATE TABLE IF NOT EXISTS room(id INTEGER PRIMARY KEY, queueKey TEXT, reader TEXT, sender TEXT)");
        sql.exec("INSERT OR IGNORE INTO room(id,queueKey) VALUES(1,?)",random());
        super(ctx,{BP_KEY:sql.exec("SELECT queueKey FROM room").one().queueKey});
        sql.exec("INSERT OR IGNORE INTO secure_mode VALUES(1)");
    }
    async fetch(request){
        const [,space,kind]=route.exec(new URL(request.url).pathname);
        const auth=request.headers.get("Authorization");
        let body;
        try { body=await request.json(); } catch { return deny(400); }
        if(!body || typeof body!=="object" || Array.isArray(body)) return deny(400);
        if(kind==="vault"){
            if(!["create","read","write"].includes(body.action)) return deny(400);
            const verifier=await digest(auth);
            if(body.action!=="create") return this.vault({verifier,body});
            const accountHash=request.headers.get("X-Account-Hash")||"";
            if(!/^[a-f0-9]{64}$/.test(accountHash) || !equal(await digest(accountHash),space)) return deny(403);
            const token=auth.slice(7);
            const reader=await digest(await digest("read/"+token));
            const sender=await digest(await digest("send/"+token));
            // Claim, verifier and token hashes commit together. Replays cannot rotate tokens.
            return this.store.transactionSync(()=>{
                const result=this.vault({verifier,body});
                if(result.ok) this.sql.exec("UPDATE room SET reader=?,sender=? WHERE id=1",reader,sender);
                return result;
            });
        }
        const {reader,sender}=this.sql.exec("SELECT reader,sender FROM room").one();
        if(!reader || !sender) return deny(401);
        const hash=await digest(auth.slice(7));
        const review=equal(hash,reader);
        if(!review && !equal(hash,sender)) return deny(401);
        if(!review && (Object.keys(body).length!==1 || typeof body.sealed!=="string" ||
            !/^BP2[A-Za-z0-9+/]{1462}==$/.test(body.sealed))) return deny(422);
        return super.fetch(new Request("https://internal/"+(review?"review":"submit"),{
            method:"POST",body:JSON.stringify(body)
        }));
    }
}
