import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
fs.mkdirSync('public',{recursive:true});
for(const name of ['index.html','about.html','contact.html','profile.js','script.js','style.css','inbox.js','dashboard.js','dashboard.css']){
    const original=name==='contact.html'?execFileSync('git',['show','HEAD:contact.html'],{encoding:'utf8'}):fs.readFileSync('../'+name,'utf8');
    let s=original.replace(/<link [^>]*https:\/\/[^>]*>/g,'');
    if(name==='index.html') s=s.replace(/"(script\.js|style\.css|inbox\.js|profile\.js|dashboard\.js|dashboard\.css)"/g,(_,asset)=>{
        const version=createHash('sha256').update(fs.readFileSync('../'+asset)).digest('hex').slice(0,12);
        return '"'+asset+'?v='+version+'"';
    });
    if(name.endsWith('.html')) s=s.replace(/<script>([\s\S]*?)<\/script>/g,(_,js)=>{
        fs.writeFileSync('public/'+name+'.js',js);
        return '<script src="/'+name+'.js"></script>';
    });
    if(name==='index.html') s=s.replace('</head>',`<meta name="apple-mobile-web-app-capable" content="yes">
<link rel="manifest" href="/app.webmanifest"></head>`).replace('</body>','<script src="lock.js"></script></body>');
    fs.writeFileSync('public/'+name,s.replace('Check the PHP host','Check the connection'));
}
fs.writeFileSync('public/app.webmanifest',JSON.stringify({name:"Budget Planner",short_name:"Budget",display:"standalone",start_url:"/",theme_color:"#0f1117",background_color:"#0f1117"}));
fs.writeFileSync('public/lock.js',`
let hiddenAt = 0;
document.addEventListener("visibilitychange",()=>{
    if(document.hidden){
        hiddenAt = Date.now();
        document.body.style.visibility = "hidden";
    } else if(getSession() && hiddenAt && Date.now()-hiddenAt>60000){
        logout();
    } else document.body.style.visibility = "";
});
window.addEventListener("pageshow", e=>{if(e.persisted) location.reload()});
`);
