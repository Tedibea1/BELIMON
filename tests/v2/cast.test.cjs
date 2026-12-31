const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const expected={
 griffeuse:['Anaïs','Assassin'],
 epeiste:['Bethy','Guerrière'],
 occultiste:['Célia','Sorcière'],
 bagarreuse:['Daniela','Tank'],
 pretresse:['Émeline','Soigneuse'],
 archere_arcanique:['Fanny','Mage'],
 exorciste:['Gwenaëlle','Soigneuse'],
 vampire:['Héloïse','Guerrière'],
 nemesis:['Iris','Tank'],
 maudite:['Johanna','Tank'],
 spectre:['Keïla','Assassin'],
 envouteuse:['Lydie','Sorcière'],
 mei:['Mei','Mage'],na_eun:['Na-eun','Soigneuse'],olivia:['Olivia','Guerrière'],paloma:['Paloma','Tank'],quintina:['Quintina','Assassin'],rina:['Rina','Sorcière']
};
test('all eighteen validated identities and lossless 3:4 PNG portraits match their existing class IDs',()=>{
 const context=vm.createContext({window:{}});
 for(const script of ['evolution.js','cast.js']) vm.runInContext(fs.readFileSync(path.join(root,'v2/js',script),'utf8'),context);
 const {BellymonCast:cast,BellymonEvolution:evolution}=context.window;
 for(const [id,[name,role]] of Object.entries(expected)){
  assert.equal(cast.nameFor(id,'old name'),name);
  assert.equal(evolution.profileFor(id).name,role);
  const local=cast.portraitFor(id);
  assert.match(local,/^assets\/characters\/[^/]+\.png$/);
  const png=fs.readFileSync(path.join(root,'v2',local));
  assert.equal(png.subarray(1,4).toString(),'PNG');
  assert.equal(png.readUInt32BE(16),1086);
  assert.equal(png.readUInt32BE(20),1448);
 }
 assert.equal(cast.nameFor('unknown','Unknown'),'Unknown');
 assert.equal(cast.portraitFor('unknown'),'../assets/characters/unknown/commun/E.png');
});

test('new characters inherit generic class profiles at every level',()=>{
 const context=vm.createContext({window:{}});
 vm.runInContext(fs.readFileSync(path.join(root,'v2/js/evolution.js'),'utf8'),context);
 const e=context.window.BellymonEvolution;
 for(const [newId,starterId] of Object.entries({exorciste:'pretresse',vampire:'epeiste',nemesis:'bagarreuse',maudite:'bagarreuse',spectre:'griffeuse',envouteuse:'occultiste',mei:'archere_arcanique',na_eun:'pretresse',olivia:'epeiste',paloma:'bagarreuse',quintina:'griffeuse',rina:'occultiste'})){
  for(let level=1;level<=100;level++)assert.deepEqual(e.characterStats(newId,level),e.characterStats(starterId,level));
 }
});
test('all eighteen characters are encounterable from floor one, while creation retains six starters',()=>{
 const context=vm.createContext({window:{}});
 for(const script of ['evolution.js','cast.js'])vm.runInContext(fs.readFileSync(path.join(root,'v2/js',script),'utf8'),context);
 const game=fs.readFileSync(path.join(root,'v2/js/game.js'),'utf8');
 // Exercise the real roster and enemy factory without the rest of the DOM application.
 const roster=game.slice(game.indexOf('const HERO_CLASSES ='),game.indexOf('const classMap ='));
 const factory=game.slice(game.indexOf('function createEnemy('),game.indexOf('function chooseEvent('));
 vm.runInContext("const EVOLUTION=window.BellymonEvolution,CAST=window.BellymonCast,makeId=()=> 'test';"+roster+factory+"window.createEnemy=createEnemy;window.starterCount=HERO_CLASSES.filter(x=>x.starter!==false).length;",context);
 assert.equal(context.window.starterCount,6);
 for(const floor of [1,20,21,100]){
  const found=new Set();
  for(let i=0;i<18;i++){
   vm.runInContext("Math.random=()=>"+((i+.5)/18),context);
   const enemy=context.window.createEnemy(floor);
   found.add(enemy.classId);assert.equal(enemy.level,floor);
  }
  assert.deepEqual([...found].sort(),Object.keys(expected).sort());
 }
});

test('Anaïs has the approved Assassinat label in French and English without changing her combat ID or mechanics',()=>{
 const context=vm.createContext({window:{}});
 for(const script of ['cast.js','bonuses.js','combat.js','i18n-dictionary.js'])vm.runInContext(fs.readFileSync(path.join(root,'v2/js',script),'utf8'),context);
 const {BellymonCast:cast,TDWCombat:c,BelimonTranslations:t}=context.window;
 const skill=c.SPECIALS.griffeuse;
 assert.equal(cast.nameFor('griffeuse','old name'),'Anaïs');
 assert.equal(skill.name,'Assassinat');assert.equal(t[skill.name],'Assassination');assert.ok(t[skill.description]);
 assert.equal(c.griffesAssassinationChance({rapidite:30},{rapidite:30}),50);
 assert.equal(c.griffesAssassinationChance({rapidite:60},{rapidite:30}),100);
 const guide=fs.readFileSync(path.join(root,'v2/js/guide.js'),'utf8');assert.match(guide,/griffeuse:\{[^\n]*skill:'Assassinat'/);
});
