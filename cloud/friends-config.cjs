const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const dir=path.join(process.env.LOCALAPPDATA,"BudgetPlanner","Friends");
const metadata=path.join(dir,"deployment.json");
const count=Number(process.argv[2]||0);
if(!Number.isInteger(count)||count<0||count>20) throw Error("Supply 0–20 invitations");
fs.mkdirSync(dir,{recursive:true});
const config=fs.existsSync(metadata)?JSON.parse(fs.readFileSync(metadata,"utf8")):
    {name:"budget-friends-"+crypto.randomBytes(6).toString("hex"),spaces:[]};
if(!/^budget-friends-[a-f0-9]{12}$/.test(config.name)) throw Error("Invalid friends deployment");
const domain=process.env.FRIENDS_SUBDOMAIN;
if(!/^[a-z0-9-]+$/.test(domain||"")) throw Error("Set FRIENDS_SUBDOMAIN to your Workers subdomain");
const origin="https://"+config.name+"."+domain+".workers.dev";
for(let i=0;i<count;i++){
    const secret=crypto.randomBytes(32).toString("hex");
    const id=crypto.createHash("sha256").update(secret).digest("hex");
    const file="Invitation-"+String(config.spaces.length+1).padStart(2,"0")+".txt";
    fs.writeFileSync(path.join(dir,file),origin+"/?space="+id+"#"+secret+"\n",{flag:"wx",mode:0o600});
    config.spaces.push(id);
    fs.writeFileSync(metadata,JSON.stringify(config),{mode:0o600});
}
if(!config.spaces.length) throw Error("Create invitations first");
const worker={
    name:config.name,main:"friends.mjs",compatibility_date:"2026-01-01",
    workers_dev:true,preview_urls:false,observability:{enabled:false},
    assets:{directory:"./friends/public",binding:"ASSETS",run_worker_first:true},
    durable_objects:{bindings:[{name:"QUEUE",class_name:"FriendInbox"}]},
    migrations:[{tag:"v1",new_sqlite_classes:["FriendInbox"]}],
    vars:{SPACES:config.spaces.join(",")}
};
fs.writeFileSync(path.join(__dirname,"wrangler.friends.jsonc"),JSON.stringify(worker,null,2));
console.log(origin,config.spaces.length,"spaces",dir);
