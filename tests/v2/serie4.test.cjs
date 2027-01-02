const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const f of ['bonuses','combat','evolution','cast','traps','combat-ui','auto','relay','capture','i18n-dictionary'])require('../../v2/js/'+f+'.js');
const C=window.TDWCombat, E=window.BellymonEvolution, UI=window.BellymonCombatUI, R=window.BellymonRelay, A=window.BellymonAuto;
const h=(classId,hp=100,maxHp=100,force=100,rapidite=0)=>({classId,hp,maxHp,energy:100,stats:{force,rapidite,constitution:0}});
const run=(p,e,action='special',effects={},turn=1,enemyAction='idle',rng=()=>.99)=>C.resolveTurn(p,e,action,{},rng,{turn,effects,enemyAction});
test('Sabrina inherits Tank stats at every level and shares Quintina’s mechanics exactly',()=>{
 for(let level=1;level<=100;level++)assert.deepEqual(E.characterStats('sabrina',level),E.characterStats('bagarreuse',level));
 assert.equal(window.BellymonCast.nameFor('sabrina','unknown'),'Sabrina');
 assert.deepEqual(C.SPECIALS.sabrina,C.SPECIALS.quintina);
 for(const hp of [100,75,55,50,25]){
  const a=run(h('sabrina',hp),h('epeiste',1000,1000)),b=run(h('quintina',hp),h('epeiste',1000,1000));
  assert.deepEqual(a.details,b.details);assert.equal(a.player.hp,b.player.hp);assert.equal(a.player.energy,95);
  assert.deepEqual(UI.describe({},1,[],{player:h('sabrina',hp)}).sides.player,UI.describe({},1,[],{player:h('quintina',hp)}).sides.player);
  assert.equal(A.chooseAction(h('sabrina',hp),h('epeiste'),1,{},()=>.4),A.chooseAction(h('quintina',hp),h('epeiste'),1,{},()=>.4));
 }
});
test('Tamara: standard Mage stats; ×1.7 direct hit and poison of 5% max HP on each of next 3 turns',()=>{
 for(let level=1;level<=100;level++)assert.deepEqual(E.characterStats('tamara',level),E.characterStats('archere_arcanique',level));
 let r=run(h('tamara'),h('epeiste',1000,1000));
 assert.equal(r.details.player.damage,170);assert.equal(r.player.energy,95);assert.equal(r.enemy.hp,830);
 assert.deepEqual(r.effects.enemy.poison,{startTurn:2,expiresTurn:4});assert.equal(r.effects.enemy.swordCons,false);
 assert.match(UI.describe({turn:1,effects:r.effects}).sides.enemy[0].label,/Intoxication.*3 t/);
 for(let turn=2;turn<=5;turn++){r=run(r.player,r.enemy,'idle',r.effects,turn);assert.equal(r.enemy.hp,830-50*Math.min(turn-1,3));}
 assert.equal(r.effects.enemy.poison,null);
});
test('poison applies through dodge, refreshes without stacking, Detox and Restoration cleanse it',()=>{
 let r=run(h('tamara'),h('epeiste',1000,1000,100,100),'special',{},1,'idle',()=>0);
 assert.equal(r.details.player.dodged,true);assert.ok(r.effects.enemy.poison);
 r=run(r.player,r.enemy,'special',r.effects,2);
 assert.equal(r.enemy.hp,780);assert.deepEqual(r.effects.enemy.poison,{startTurn:2,expiresTurn:5});
 const blocked=run(h('tamara'),h('exorciste',1000,1000),'special',{},1,'special');
 assert.equal(blocked.effects.enemy.poison,null);
 for(const id of ['exorciste','na_eun']){
  const effects=C.normalizeEffects({enemy:{poison:{startTurn:2,expiresTurn:4}}});
  const cured=run(h('epeiste'),h(id,1000,1000),'idle',effects,2,'special');
  assert.equal(cured.effects.enemy.poison,null);assert.equal(cured.enemy.hp,1000);
 }
});
test('poison follows owner into reserve, ticks once per finished turn and expires; KO is reported',()=>{
 const d={activeWaifuId:'b',waifus:[{id:'a',...h('epeiste',5,100)},{id:'b',...h('sabrina')}],tower:{combat:{reserveEffects:[{heroId:'a',effect:{poison:{startTurn:2,expiresTurn:4}}}],effects:C.normalizeEffects()},event:{state:'fighting',enemy:h('tamara')}}};
 const events=R.finishTurn(d,2);
 assert.equal(d.waifus[0].hp,0);assert.equal(events[0].damage,5);assert.equal(events[0].heroId,'a');assert.ok(events[0].ko);
 R.finishTurn(d,3);R.finishTurn(d,4);assert.equal(R.reserveEffect(d,'a').poison,null);
});
test('poison can win a fight following a missed capture, and carries through JSON save',()=>{
 const fx=C.normalizeEffects({enemy:{poison:{startTurn:2,expiresTurn:4}}});
 const p=h('tamara'), e=h('epeiste',5,100);
 const r=window.BellymonCapture.attempt(p,e,{},()=>.99,{turn:2,effects:JSON.parse(JSON.stringify(fx)),enemyAction:'idle'});
 assert.equal(r.success,false);assert.equal(r.result,'won');assert.equal(r.enemy.hp,0);assert.match(r.reports.enemy.join(' '),/Intoxication.*5 PV/);
});

test('Intoxication replaces Poison in French labels, special description and English UI translations',()=>{
 const t=window.BelimonTranslations, description=C.SPECIALS.tamara.description;
 assert.match(description,/intoxication/i);
 assert.match(t[description],/food poisoning/i);
 assert.equal(t['Intoxication'],'Food Poisoning');
 assert.equal(t['Intoxication · 〚0〛 t.'],'Food Poisoning · 〚0〛 turns');
 const r=run(h('tamara'),h('epeiste',1000,1000));
 assert.match(r.reports.player.join(' '),/intoxication/i);
});
