import "./build.mjs";
import fs from "node:fs";
const out="friends/public/";
fs.mkdirSync(out,{recursive:true});
fs.cpSync("public",out,{recursive:true,filter:path=>!/(about|contact)\.html/.test(path)});
fs.copyFileSync("friends-client.js",out+"friends-client.js");

// Apply only to the isolated friends bundle. Fail on upstream layout changes.
function edit(file,changes){
    let src=fs.readFileSync(out+file,"utf8").replaceAll("\r\n","\n");
    for(const [before,after] of changes){
        if(src.split(before).length!==2) throw Error(file+" unexpected template: "+before);
        src=src.replace(before,()=>after);
    }
    src=src.replaceAll(/localStorage\.(getItem|setItem|removeItem)/g,"friends.storage.$1");
    fs.writeFileSync(out+file,src);
}
edit("index.html",[
    ['<title>Budget Planner</title>','<title>Budget Planner Multi-User</title>'],
    ['<script src="profile.js','<script src="friends-client.js"></script><script src="profile.js'],
    ['<div class="auth-tabs">','<p id="friendStatus" style="margin-bottom:1em"></p><div class="auth-tabs">'],
    ['<div id="syncPanel"',[
        '<details style="margin:1em 0;line-height:1.6"><summary>Account &amp; iPhone setup</summary>',
        '<p>Save your sign-in link for other devices. Keep your password safe. It cannot be reset here.</p>',
        '<button class="btn-tool" id="copyHome">Copy sign-in link</button>',
        '<p>Open the bell → End-to-end encryption → Copy iPhone script. Save in Scriptable as Budget Seal.</p>',
        '<p>In Shortcuts use your selected bank alerts. Pass source (App) and text (Title + Body) as JSON to Budget Seal. POST only sealed = Script Result as JSON. Paste the Authorization value into the Authorization header. Never share this shortcut.</p>',
        '<button class="btn-tool" id="copyEndpoint">Copy inbox URL</button> ',
        '<button class="btn-tool" id="copyAuthorization">Copy Authorization</button>',
        '<p id="friendInfo" role="status"></p></details><div id="syncPanel"'
    ].join("\n")],
    ['</head>','<style>#navAbout,#navContact,#authLinkAbout,#authLinkContact,#disconnectInbox,#tabRegister[hidden]{display:none!important}</style></head>'],
    ['Review each payment before adding it to your budget.','Clear matches record automatically. Review uncertain alerts within 24 hours.'],
    ['Enable in Safari first to use your login on other devices.','Checking encrypted sync…']
]);
edit("sync.js",[
    ['location.origin + "/" + user','location.origin + "/" + friends.id + "/" + user'],
    ['headers["X-Inbox-Read"] = owner','headers["X-Account-Hash"] = owner'],
    ['fetch("/vault"','fetch(friends.base+"vault"']
]);
edit("inbox.js",[['fetch("inbox.php"','fetch(friends.base+"inbox.php"']]);
edit("profile.js",[
    ['remote = null\n) {','remote = null, enrolling = null\n) {'],
    ['await persist(\n            profile,\n            JSON.stringify(state)\n        );',
     'if (!enrolling) throw Error("Missing profile");\n        await friends.enroll(enrolling,profile,state);'],
    ['function persist(profile, json)','function persist(profile, json, prepareOnly=false)'],
    ['localStorage.setItem(\n        storage,','if(prepareOnly) return {salt,iv:base64(iv),body:base64(new Uint8Array(bytes))};\n    localStorage.setItem(\n        storage,']
]);
edit("script.js",[
    ['const credential=typeof cloudCredential','await friends.select(user); const credential=typeof cloudCredential'],
    ['err, recover=false)', 'err, recover=false, enrolling=false)'],
    ['const verifier=recover ?','const verifier=recover || enrolling ?'],
    ['await openProfile(user, pass,remote);\n        if(recover) {',
     'const sender=await friends.hash("send/"+credential);\n        await openProfile(user,pass,remote,enrolling?credential:null);\n        friends.setup(sender);\n        if(recover || enrolling) {'],
    ['users[user]=await hashPassword(pass);\n    saveUsers(users);\n    await unlock(user, pass, err);',
     'await unlock(user,pass,err,false,true);'],
    ['if(recover){\n            loginAttempts++;',
     'if(enrolling) return showAuthErr(err,error.status===409?"Username already registered. Choose another or sign in.":"Could not register. Check your connection or wait a minute and try again.");\n        if(recover){\n            loginAttempts++;'],
    ['Check login details or enable cloud sync in Safari under Profile.', 'Check your sign-in link, username and password.']
]);
