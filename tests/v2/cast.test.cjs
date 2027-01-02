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
 mei:['Mei','Mage'],na_eun:['Na-eun','Soigneuse'],olivia:['Olivia','Guerrière'],paloma:['Paloma','Tank'],quintina:['Quintina','Assassin'],rina:['Rina','Sorcière'],sabrina:['Sabrina','Tank'],tamara:['Tamara','Mage'],ursula:['Ursula','Sorcière'],valentina:['Valentina','Sorcière'],wendy:['Wendy','Sorcière'],ziyi:['Ziyi','Tank'],xia:['Xia','Tank'],yuna:['Yuna','Soigneuse']
};
test('all twenty-six validated identities and lossless 3:4 PNG portraits match their existing class IDs',()=>{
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
 for(const [newId,starterId] of Object.entries({exorciste:'pretresse',vampire:'epeiste',nemesis:'bagarreuse',maudite:'bagarreuse',spectre:'griffeuse',envouteuse:'occultiste',mei:'archere_arcanique',na_eun:'pretresse',olivia:'epeiste',paloma:'bagarreuse',quintina:'griffeuse',rina:'occultiste',sabrina:'bagarreuse',tamara:'archere_arcanique',ursula:'occultiste',valentina:'occultiste',wendy:'occultiste',ziyi:'bagarreuse',xia:'bagarreuse',yuna:'pretresse'})){
  for(let level=1;level<=100;level++)assert.deepEqual(e.characterStats(newId,level),e.characterStats(starterId,level));
 }
});
test('all twenty-six characters are encounterable from floor one, while creation retains only Anaïs, Bethy and Fanny',()=>{
 const context=vm.createContext({window:{}});
 for(const script of ['evolution.js','cast.js'])vm.runInContext(fs.readFileSync(path.join(root,'v2/js',script),'utf8'),context);
 const game=fs.readFileSync(path.join(root,'v2/js/game.js'),'utf8');
 // Exercise the real roster and enemy factory without the rest of the DOM application.
 const roster=game.slice(game.indexOf('const HERO_CLASSES ='),game.indexOf('const classMap ='));
 const factory=game.slice(game.indexOf('function createEnemy('),game.indexOf('function chooseEvent('));
 vm.runInContext("const EVOLUTION=window.BellymonEvolution,CAST=window.BellymonCast,makeId=()=> 'test';"+roster+factory+"window.createEnemy=createEnemy;window.starters=HERO_CLASSES.filter(x=>x.starter!==false).map(x=>x.id);",context);
 assert.deepEqual([...context.window.starters].sort(),['archere_arcanique','epeiste','griffeuse']);
 for(const floor of [1,20,21,100]){
  const found=new Set();
  for(let i=0;i<26;i++){
   vm.runInContext("Math.random=()=>"+((i+.5)/26),context);
   const enemy=context.window.createEnemy(floor);
   found.add(enemy.classId);const levels=context.window.BellymonEvolution.enemyLevelRange(floor);assert.ok(enemy.level>=levels.min&&enemy.level<=levels.max);
  }
  assert.deepEqual([...found].sort(),Object.keys(expected).sort());
 }
});

test('all twenty-six approved food-themed skill names match the guide and English translations without changing stable IDs',()=>{
 const context=vm.createContext({window:{}});
 for(const script of ['cast.js','bonuses.js','combat.js','i18n-dictionary.js'])vm.runInContext(fs.readFileSync(path.join(root,'v2/js',script),'utf8'),context);
 const {BellymonCast:cast,TDWCombat:c,BelimonTranslations:t}=context.window;
 const skills={
  griffeuse:['Coup de couteau','Knife Strike'],epeiste:['Coup de fourchette','Fork Strike'],
  bagarreuse:['Digestion lente','Slow Digestion'],archere_arcanique:['Brochette','Skewer'],
  occultiste:['Indigestion','Indigestion'],pretresse:['Repas revigorant','Hearty Meal'],
  vampire:['Pique-assiette','Freeloader'],spectre:['Vapeur furtive','Steam Veil'],
  nemesis:['Couvercle','Lid'],maudite:['Oursin','Sea Urchin'],envouteuse:['Voracité','Voracity'],
  exorciste:['Détox','Detox'],mei:['Seconde portion','Second Helping'],na_eun:['Restauration','Restoration'],
  olivia:['Casse-croûte','Snack Attack'],paloma:['Faim de loup','Ravenous Hunger'],quintina:['Plat brûlant','Scalding Plate'],rina:['Clone de brume','Mist Clone'],sabrina:['Plat brûlant','Scalding Plate'],tamara:['Météore Burger','Meteor Burger'],ursula:['Coupe-faim','Appetite Suppressant'],valentina:['Festin maudit','Cursed Feast'],wendy:['Shot de tequila','Tequila Shot'],ziyi:['Prise mutuelle','Mutual Gaining'],xia:['Surcharge','Overstuffed'],yuna:['Addition salée','Hefty Bill']
 };
 assert.deepEqual(Object.keys(c.SPECIALS).sort(),Object.keys(skills).sort());
 const guide=fs.readFileSync(path.join(root,'v2/js/guide.js'),'utf8');
 for(const [id,[fr,en]] of Object.entries(skills)){
  const skill=c.SPECIALS[id];assert.equal(skill.name,fr,id);assert.equal(t[fr],en,id);assert.ok(t[skill.description],id+' description translated');
  assert.ok(guide.includes(id+':{')&&guide.split('\n').find(line=>line.trimStart().startsWith(id+':{')).includes("skill:'"+fr+"'"),id+' guide matches');
  if(['paloma','quintina','sabrina','tamara','ursula','valentina','wendy','ziyi','xia','yuna'].includes(id))assert.ok(guide.split('\n').find(line=>line.trimStart().startsWith(id+':{')).includes("description:'"+skill.description+"'"),id+' description matches');
 }
 assert.equal(cast.nameFor('griffeuse','old name'),'Anaïs');
 assert.equal(c.griffesAssassinationChance({rapidite:30},{rapidite:30}),50);
 assert.equal(c.griffesAssassinationChance({rapidite:60},{rapidite:30}),100);
 assert.equal(t['Digestion lente · 〚0〛 t.'],'Slow Digestion · 〚0〛 turns');
 assert.equal(t['Casse-croûte : bouclier détruit.'],'Snack Attack: shield destroyed.');
 assert.equal(t['Marque de Seconde portion bloquée par Détox.'],'Second Helping mark blocked by Detox.');
});
