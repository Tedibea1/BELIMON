const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const release='a'.repeat(40);
function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'belimon-release-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const html=fs.readFileSync(path.join(root,'v2/index.html'),'utf8');
 fs.mkdirSync(path.join(dir,'v2'),{recursive:true});fs.writeFileSync(path.join(dir,'v2/index.html'),html);
 fs.writeFileSync(path.join(dir,'index.html'),'V1 unchanged');
 const refs=[...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))(?:\?[^"]*)?"/g)].map(x=>x[1]);
 for(const rel of [...refs,'assets/characters/griffeuse.png','assets/characters/epeiste.png','assets/characters/tamara-idle.mp4','assets/characters/sabrina-idle.mp4','assets/characters/rina-idle.mp4','assets/characters/quintina-idle.mp4','assets/characters/paloma-idle.mp4','assets/characters/olivia-idle.mp4','assets/characters/na_eun-idle.mp4','assets/characters/mei-idle.mp4','assets/characters/envouteuse-idle.mp4','assets/characters/spectre-idle.mp4','assets/characters/maudite-idle.mp4','assets/characters/nemesis-idle.mp4','assets/characters/vampire-idle.mp4','assets/characters/exorciste-idle.mp4','assets/characters/archere_arcanique-idle.mp4','assets/characters/pretresse-idle.mp4','assets/characters/bagarreuse-idle.mp4','assets/characters/occultiste-idle.mp4','assets/characters/epeiste-idle.mp4','assets/characters/griffeuse-idle.mp4','assets/characters/ursula-idle.mp4','assets/characters/ursula.png','assets/characters/valentina.png','assets/characters/valentina-idle.mp4','assets/characters/wendy.png','assets/characters/wendy-idle.mp4','assets/characters/ziyi.png','assets/characters/ziyi-idle.mp4','assets/characters/xia.png','assets/characters/xia-idle.mp4','assets/characters/yuna.png','assets/characters/yuna-idle.mp4','../assets/audio/exploration.mp3']){
  const p=path.resolve(dir,'v2',rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,rel);
 }
 return dir;
}
function build(dir,rev=release){
 const r=spawnSync(process.execPath,[path.join(root,'.github/scripts/version-v2.cjs'),dir,rev],{encoding:'utf8'});
 assert.equal(r.status,0,r.stderr);
 return fs.readFileSync(path.join(dir,'v2/index.html'),'utf8');
}
test('deployment automatically versions all script/style links, portraits and audio; V1 untouched',t=>{
 const dir=fixture(t),html=build(dir);
 const refs=[...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))\?v=([a-f0-9]{16})"/g)];
 assert.ok(refs.length>40,'all local CSS and JS should get content hashes');
 assert.ok(refs.some(x=>x[1]==='../js/launcher.js'));
 assert.ok(refs.some(x=>x[1]==='js/cast.js'));
 assert.equal(fs.readFileSync(path.join(dir,'index.html'),'utf8'),'V1 unchanged');
 assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'v2/release.json'))).release,release);
 const match=html.match(/<script id="belimonReleaseData">([\s\S]*?)<\/script>/);
 assert.ok(match);
 const ctx=vm.createContext({window:{}});vm.runInContext(match[1],ctx);
 assert.equal(ctx.window.BelimonRelease.id,release);
 const versions=ctx.window.BelimonRelease.assets;
 assert.match(versions['assets/characters/griffeuse.png'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/tamara-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/sabrina-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/rina-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/quintina-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/paloma-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/olivia-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/na_eun-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/mei-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/envouteuse-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/spectre-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/maudite-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/nemesis-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/vampire-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/exorciste-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/archere_arcanique-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/pretresse-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/bagarreuse-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/occultiste-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/epeiste-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/griffeuse-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/ursula-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/ursula.png'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/valentina.png'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/valentina-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/wendy.png'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/wendy-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/ziyi.png'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/ziyi-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/xia.png'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/xia-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/yuna.png'],/^[a-f0-9]{16}$/);
 assert.match(versions['assets/characters/yuna-idle.mp4'],/^[a-f0-9]{16}$/);
 assert.match(versions['../assets/audio/exploration.mp3'],/^[a-f0-9]{16}$/);
 const portrait=versions['assets/characters/griffeuse.png'];
 const bethy=versions['assets/characters/epeiste.png'];
 // Build from pristine source again, as the deployment does.
 fs.writeFileSync(path.join(dir,'v2/index.html'),fs.readFileSync(path.join(root,'v2/index.html')));
 fs.writeFileSync(path.join(dir,'v2/assets/characters/griffeuse.png'),'new portrait');
 const html2=build(dir,'b'.repeat(40));
 vm.runInContext(html2.match(/<script id="belimonReleaseData">([\s\S]*?)<\/script>/)[1],ctx);
 assert.notEqual(ctx.window.BelimonRelease.assets['assets/characters/griffeuse.png'],portrait);
 assert.equal(ctx.window.BelimonRelease.assets['assets/characters/epeiste.png'],bethy);
});
test('cast serves the versioned portrait only on deployments, preserving local mode',()=>{
 for(const releaseData of [undefined,{assets:{'assets/characters/griffeuse.png':'1234567890abcdef'}}]){
  const ctx=vm.createContext({window:{BelimonRelease:releaseData}});
  vm.runInContext(fs.readFileSync(path.join(root,'v2/js/cast.js'),'utf8'),ctx);
  assert.equal(ctx.window.BellymonCast.portraitFor('griffeuse'),'assets/characters/griffeuse.png'+(releaseData?'?v=1234567890abcdef':''));
  assert.equal(ctx.window.BellymonCast.portraitFor('epeiste'),'assets/characters/epeiste.png');
 }
});
test('update check redirects only stale online startup and preserves locale, edition and saves',async()=>{
 const code=fs.readFileSync(path.join(root,'v2/js/release.js'),'utf8');
 for(const [protocol,current,target,alreadyRequested,expected] of [
  ['https:',release,'b'.repeat(40),false,true],
  ['https:',release,release,false,false],
  ['https:',release,'b'.repeat(40),true,false],
  ['file:',release,'b'.repeat(40),false,false],
  ['https:',null,'b'.repeat(40),false,false]
 ]){
  const redirects=[],classes=new Set(),requests=[],url=new URL(protocol==='file:'?'file:///game/v2/index.html':'https://example.test/BELIMON/v2/?edition=2&locale=fr');
  if(alreadyRequested)url.searchParams.set('release',target);
  const ctx=vm.createContext({window:{BelimonRelease:{id:current}},document:{documentElement:{classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)}}},location:{href:url.href,protocol,replace:x=>redirects.push(x)},URL,AbortController,setTimeout,clearTimeout,fetch:async(url,options)=>{requests.push([String(url),options.cache]);return {ok:true,json:async()=>({release:target})};}});
  vm.runInContext(code,ctx);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(redirects.length,expected?1:0);
  assert.equal(classes.size,0);
  if(protocol==='https:'&&current){assert.equal(requests.length,1);assert.equal(requests[0][1],'no-store');}
  else assert.equal(requests.length,0);
  if(expected){
   const next=new URL(redirects[0]);assert.equal(next.searchParams.get('release'),target);assert.equal(next.searchParams.get('edition'),'2');assert.equal(next.searchParams.get('locale'),'fr');
  }
 }
});

test('only approved idle assets resolve and deployed video URL uses the release digest',()=>{
 for(const releaseData of [undefined,{assets:{'assets/characters/tamara-idle.mp4':'0123456789abcdef','assets/characters/sabrina-idle.mp4':'fedcba9876543210','assets/characters/rina-idle.mp4':'b491c285cc8a1de3','assets/characters/quintina-idle.mp4':'dce51589e6e14515','assets/characters/paloma-idle.mp4':'7903abd0b3daa123','assets/characters/olivia-idle.mp4':'289c1fd1a774f959','assets/characters/na_eun-idle.mp4':'12d19778d4ef4ebf','assets/characters/mei-idle.mp4':'3835d0ee088ed17d','assets/characters/envouteuse-idle.mp4':'8a23d88c809ed98f','assets/characters/spectre-idle.mp4':'9bec838e9ed11252','assets/characters/maudite-idle.mp4':'c7dbd14b0058ea7d','assets/characters/nemesis-idle.mp4':'7bcf431e0635f2f1','assets/characters/vampire-idle.mp4':'acd47ead33d53475','assets/characters/exorciste-idle.mp4':'a65bacf6e17a4c96','assets/characters/archere_arcanique-idle.mp4':'827976f94c549818','assets/characters/pretresse-idle.mp4':'d540a1940ce92903','assets/characters/bagarreuse-idle.mp4':'04b67f0bdc3ce37f','assets/characters/occultiste-idle.mp4':'3776a30616ce5c23','assets/characters/epeiste-idle.mp4':'8402aefe51a1e09f','assets/characters/griffeuse-idle.mp4':'ecf9c64e3413dc75','assets/characters/ursula-idle.mp4':'c6a9f5f28fef5a1f','assets/characters/ursula.png':'07e4fbc422e412d6'}}]){
  const ctx=vm.createContext({window:{BelimonRelease:releaseData}});
  vm.runInContext(fs.readFileSync(path.join(root,'v2/js/cast.js'),'utf8'),ctx);
  assert.equal(ctx.window.BellymonCast.idleFor('tamara'),'assets/characters/tamara-idle.mp4'+(releaseData?'?v=0123456789abcdef':''));
  assert.equal(ctx.window.BellymonCast.idleFor('sabrina'),'assets/characters/sabrina-idle.mp4'+(releaseData?'?v=fedcba9876543210':''));
  assert.equal(ctx.window.BellymonCast.idleFor('rina'),'assets/characters/rina-idle.mp4'+(releaseData?'?v=b491c285cc8a1de3':''));
  assert.equal(ctx.window.BellymonCast.idleFor('quintina'),'assets/characters/quintina-idle.mp4'+(releaseData?'?v=dce51589e6e14515':''));
  assert.equal(ctx.window.BellymonCast.idleFor('paloma'),'assets/characters/paloma-idle.mp4'+(releaseData?'?v=7903abd0b3daa123':''));
  assert.equal(ctx.window.BellymonCast.idleFor('olivia'),'assets/characters/olivia-idle.mp4'+(releaseData?'?v=289c1fd1a774f959':''));
  assert.equal(ctx.window.BellymonCast.idleFor('na_eun'),'assets/characters/na_eun-idle.mp4'+(releaseData?'?v=12d19778d4ef4ebf':''));
  assert.equal(ctx.window.BellymonCast.idleFor('mei'),'assets/characters/mei-idle.mp4'+(releaseData?'?v=3835d0ee088ed17d':''));
  assert.equal(ctx.window.BellymonCast.idleFor('envouteuse'),'assets/characters/envouteuse-idle.mp4'+(releaseData?'?v=8a23d88c809ed98f':''));
  assert.equal(ctx.window.BellymonCast.idleFor('spectre'),'assets/characters/spectre-idle.mp4'+(releaseData?'?v=9bec838e9ed11252':''));
  assert.equal(ctx.window.BellymonCast.idleFor('maudite'),'assets/characters/maudite-idle.mp4'+(releaseData?'?v=c7dbd14b0058ea7d':''));
  assert.equal(ctx.window.BellymonCast.idleFor('nemesis'),'assets/characters/nemesis-idle.mp4'+(releaseData?'?v=7bcf431e0635f2f1':''));
  assert.equal(ctx.window.BellymonCast.idleFor('vampire'),'assets/characters/vampire-idle.mp4'+(releaseData?'?v=acd47ead33d53475':''));
  assert.equal(ctx.window.BellymonCast.idleFor('exorciste'),'assets/characters/exorciste-idle.mp4'+(releaseData?'?v=a65bacf6e17a4c96':''));
  assert.equal(ctx.window.BellymonCast.idleFor('archere_arcanique'),'assets/characters/archere_arcanique-idle.mp4'+(releaseData?'?v=827976f94c549818':''));
  assert.equal(ctx.window.BellymonCast.idleFor('pretresse'),'assets/characters/pretresse-idle.mp4'+(releaseData?'?v=d540a1940ce92903':''));
  assert.equal(ctx.window.BellymonCast.idleFor('bagarreuse'),'assets/characters/bagarreuse-idle.mp4'+(releaseData?'?v=04b67f0bdc3ce37f':''));
  assert.equal(ctx.window.BellymonCast.idleFor('occultiste'),'assets/characters/occultiste-idle.mp4'+(releaseData?'?v=3776a30616ce5c23':''));
  assert.equal(ctx.window.BellymonCast.idleFor('epeiste'),'assets/characters/epeiste-idle.mp4'+(releaseData?'?v=8402aefe51a1e09f':''));
  assert.equal(ctx.window.BellymonCast.idleFor('griffeuse'),'assets/characters/griffeuse-idle.mp4'+(releaseData?'?v=ecf9c64e3413dc75':''));
  assert.equal(ctx.window.BellymonCast.idleFor('ursula'),'assets/characters/ursula-idle.mp4'+(releaseData?'?v=c6a9f5f28fef5a1f':''));
  assert.equal(ctx.window.BellymonCast.portraitFor('ursula'),'assets/characters/ursula.png'+(releaseData?'?v=07e4fbc422e412d6':''));
  assert.equal(ctx.window.BellymonCast.idleFor('constructor'),null);
 }
});

test('Rina idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/rina-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'b491c285cc8a1de3e9c35220ae556114df78b685d95cbbd75cee316fba525747');
});

test('Quintina idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/quintina-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'dce51589e6e14515dff57b4d4b693b02d27b32bcbbbfce6357f2164aba01bd90');
});

test('Paloma idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/paloma-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'7903abd0b3daa123b2664572c1f1196c88af5ea4cef3bfc9b093ad6d2b2f3724');
});

test('Olivia idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/olivia-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'289c1fd1a774f95980deaef64f14e0ba96cf1deaedf12f661126eee487982f24');
});

test('Na-eun idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/na_eun-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'12d19778d4ef4ebf8a18fd982143b50a43ebf9f96ae861db820d7897db5233e7');
});

test('Mei idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/mei-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'3835d0ee088ed17d8073234d2791885467939f8ff5f1020877badbc91cb262a3');
});

test('Lydie idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/envouteuse-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'8a23d88c809ed98fdc300ce465fe863549b7cce7da34cd36ab2bcaf41f1ed4e7');
});

test('Keïla idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/spectre-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'9bec838e9ed11252740a68200e6d26751ca11f23795a7547aa53c2f203a62db1');
});

test('Johanna idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/maudite-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'c7dbd14b0058ea7da8fcde7930bf15bc6c115b5926f239285cc17d553a1cd9ff');
});

test('Iris idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/nemesis-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'7bcf431e0635f2f1f840763f3cdeae280ca5a465d8d63ad3b44000d4105c3774');
});

test('Héloïse idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/vampire-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'acd47ead33d53475f38ea7f24660aa503cc47b4bd07365e972d9646fc2c84ff2');
});

test('Gwenaëlle idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/exorciste-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'a65bacf6e17a4c96939fdac5878a964473eacd73cbf154d66fd42df1b713780e');
});

test('Fanny idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/archere_arcanique-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'827976f94c549818d9228ede965224808a93a546f979dc18c7ba3a7dc3f746af');
});

test('Émeline idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/pretresse-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'d540a1940ce929031f9845c38ac7a181449690fe40452ab7d9abe95e0fb83498');
});

test('Daniela idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/bagarreuse-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'04b67f0bdc3ce37fd6ff26bebab95da8fa5c4a2aaee513ac6778970e9a90dce9');
});

test('Célia idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/occultiste-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'3776a30616ce5c233b6ce2c100cffe959ad7735725bbcbe0e3f1dc0949d9a3b1');
});

test('Bethy idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/epeiste-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'8402aefe51a1e09f3b8e7e620a9945f10838c7d494591c4fb7d799ef671eb4a2');
});

test('Anaïs idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/griffeuse-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'ecf9c64e3413dc75b1e3c6be0502873148e7a046bcdea149a6fa05fd0afc0b8a');
});

test('Ursula idle asset matches the approved clip',()=>{
 const b=fs.readFileSync(path.join(root,'v2/assets/characters/ursula-idle.mp4'));
 assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),'c6a9f5f28fef5a1f65d893a086a5f69808bed24530b5a87c8bd909d769cd6ca7');
 assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'v2/assets/characters/ursula.png'))).digest('hex'),'07e4fbc422e412d61e0a70a28c595e4ae02e30a7a80ff040f4539810eb0dfdb5');
});

test('Valentina assets match the approved portrait and animation',()=>{
 const hash=p=>require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'v2/assets/characters',p))).digest('hex');
 assert.equal(hash('valentina.png'),'f998c2f1f41b9ba75c5e9ea25412107389f99292baa0d3f3e1be7ab509836fbb');
 assert.equal(hash('valentina-idle.mp4'),'2d91efb8fbbaae4b76146b52fe3ee5b5b70036c8f33090086ee1025e6f625dc3');
});

test('approved Wendy portrait and idle bytes',()=>{
 const hash=name=>require('crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'v2/assets/characters',name))).digest('hex');
 assert.equal(hash('wendy.png'),'5526cae427fa2d7d3b219c0f8afab38b17135c1749aaa94aea00ed14a2fec219');
 assert.equal(hash('wendy-idle.mp4'),'06657fb440c086cbbf8b565bc955a8967d0153440ab8703f2eab4decabdf2be7');
});

test('approved Ziyi portrait and idle bytes',()=>{
 const hash=name=>require('crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'v2/assets/characters',name))).digest('hex');
 assert.equal(hash('ziyi.png'),'09632ea34e91aecfaf615b5884c21b98f24bebe689824e825c04b244710d25e6');
 assert.equal(hash('ziyi-idle.mp4'),'dcb4c0990e9e745861a5cd25dfe3b0513fd8df8ba44c8d8b999cdfdc114e94c6');
});

test('approved Xia dusk portrait and gentle lean animation bytes',()=>{
 const hash=name=>require('crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'v2/assets/characters',name))).digest('hex');
 assert.equal(hash('xia.png'),'7364cc204b67973d757557066ecbdb8108bf2ffb785b02c9da3699552a36da11');
 assert.equal(hash('xia-idle.mp4'),'1a2a3fd4901058f68a77acff71aa1ac8ae3d4334215d2b9816306598c611b325');
});

test('approved Yuna portrait and classic idle bytes',()=>{
 const hash=name=>require('crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'v2/assets/characters',name))).digest('hex');
 assert.equal(hash('yuna.png'),'e3474fabd8db0ae8bfc6182396892b35fe112d5d9dd678aee448cbb8819adbca');
 assert.equal(hash('yuna-idle.mp4'),'a4fcc725fe825960729c28dd05dd056bfe1fbe8fc4fcb2a13e5070249ebbd669');
});
