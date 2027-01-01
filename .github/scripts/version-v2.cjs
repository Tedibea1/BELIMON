/* Generate cache-busted BELIMON V2 page assets for the Pages artifact only. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||'.');
const release=process.argv[3]||process.env.GITHUB_SHA;
if(!/^[a-f0-9]{40}$/.test(release||''))throw Error('Missing Git release SHA');
const v2=path.join(root,'v2');
const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,16);
const manifest={};
function walk(dir){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,entry.name);
  if(entry.isDirectory())walk(file);
  else if(entry.isFile()){
   const rel=path.relative(v2,file).split(path.sep).join('/');
   manifest[rel]=digest(file);
  }
 }
}
for(const dir of ['assets/characters','../assets/audio'])walk(path.resolve(v2,dir));
const index=path.join(v2,'index.html');
let html=fs.readFileSync(index,'utf8');
const marker='<script id="belimonReleaseData">window.BelimonRelease=null;</script>';
if(!html.includes(marker))throw Error('Missing V2 release data marker');
html=html.replace(marker,'<script id="belimonReleaseData">window.BelimonRelease='+JSON.stringify({id:release,assets:manifest}).replace(/</g,'\\u003c')+';</script>');
html=html.replace(/((?:src|href)=")([^":?#]+\.(?:js|css))(?:\?[^"]*)?"/g,(_,prefix,rel)=>prefix+rel+'?v='+digest(path.resolve(v2,rel))+'"');
fs.writeFileSync(index,html);
fs.writeFileSync(path.join(v2,'release.json'),JSON.stringify({release})+'\n');
console.log('Versioned BELIMON V2 release '+release+' with '+Object.keys(manifest).length+' dynamic assets.');
