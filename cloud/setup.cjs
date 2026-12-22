// Windows only. Keep credentials out of project files, command arguments and logs.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync,spawnSync}=require('node:child_process');
const {randomBytes}=require('node:crypto');
process.chdir(__dirname);
const {name}=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'));
const action=process.argv[2];
if(!['deploy','check','write','read'].includes(action)) throw Error('Choose deploy, check, write or read');
function run(args,input){
    const result=spawnSync('cmd.exe',['/d','/c','npx.cmd','--yes','wrangler@4.176.2',...args],{
        stdio:[input?'pipe':'inherit','inherit','inherit'],input,env:{...process.env,WRANGLER_SEND_METRICS:'false'}
    });
    if(result.status!==0) throw Error('Wrangler failed');
}
if(action==='check'||action==='deploy'){
    execFileSync(process.execPath,['build.mjs']);
    if(action==='check'){run(['deploy','--dry-run']);process.exit(0)}
}
const {Entry}=require(path.join(process.env.APPDATA,'npm','node_modules','@napi-rs','keyring'));
const entry=new Entry('Budget Planner '+name,'inbox');
let stored=entry.getPassword();
if(!stored){
    if(action!=='deploy') throw Error('Deploy first');
    const secret=()=>randomBytes(32).toString('hex');
    entry.setPassword(JSON.stringify({BP_WRITE:secret(),BP_READ:secret(),BP_KEY:secret()}));
    stored=entry.getPassword();
}
if(!stored) throw Error('Credential storage unavailable');
if(action==='deploy'){
    run(['deploy','--keep-vars']);
    run(['secret','bulk'],stored);
}else{
    if(!process.stdout.isTTY) throw Error('Use an interactive private terminal');
    console.log(JSON.parse(stored)[action==='write'?'BP_WRITE':'BP_READ']);
}
