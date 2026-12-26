'use strict';
// Rebuild sample.js and the portable file with no package installation.
const fs=require('node:fs');
const path=require('node:path');
process.chdir(path.join(__dirname,'..'));
const read=p=>fs.readFileSync(p,'utf8');
const demo=JSON.parse(read('examples/crossing.json'));
const uri='examples/crossing.webm';
const sample='const DEMO_NOTES = '+JSON.stringify(demo.notes,null,2).replaceAll('<','\\u003c')+';\nconst DEMO_URL = "'+uri+'";\n';
fs.writeFileSync('sample.js',sample);
const data='data:video/webm;base64,'+fs.readFileSync(uri).toString('base64');
let page=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+read('style.css')+'</style>');
for (const f of ['core.js','sample.js','app.js']){
  const js=f==='sample.js'?sample.replace(uri,data):read(f);
  page=page.replace('<script src="'+f+'"></script>',()=>'<script>\n'+js+'</script>');
}
page=page.replace('<head>',()=>'<head>\n<!--\n'+read('LICENSE')+'-->').replace("script-src 'self' 'unsafe-inline'","script-src 'unsafe-inline'");
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/Cutnote-Local.html',page);
