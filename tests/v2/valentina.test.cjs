const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const f of ['bonuses','combat','evolution','cast','traps','combat-ui','auto','relay','capture','i18n-dictionary'])require('../../v2/js/'+f+'.js');
const C=window.TDWCombat,E=window.BellymonEvolution,UI=window.BellymonCombatUI,R=window.BellymonRelay,A=window.BellymonAuto;
const h=(classId,hp=1000,constitution=100,rapidite=0)=>({classId,hp,maxHp:1000,energy:100,stats:{force:100,rapidite,constitution}});
const run=(p,e,action='special',effects={},turn=1,enemyAction='idle',rng=()=>.99)=>C.resolveTurn(p,e,action,{},rng,{turn,effects,enemyAction});
const dur=(startTurn=2,expiresTurn=4)=>({startTurn,expiresTurn});
test('Valentina Sorcière: Festin maudit deals ×1.5, costs 5 EN and applies −40% CON to both owners for the next 3 turns',()=>{
 for(let l=1;l<=100;l++)assert.deepEqual(E.characterStats('valentina',l),E.characterStats('occultiste',l));
 let r=run(h('valentina'),h('epeiste'));
 assert.equal(r.details.player.damage,75);assert.equal(r.player.energy,95);
 for(const side of ['player','enemy']){
  assert.deepEqual(r.effects[side].cursedFeast,dur());
  assert.equal(C.penaltyFor(r.effects[side],1).constitution,0);
  assert.equal(C.penaltyFor(r.effects[side],2).constitution,.4);
  assert.match(UI.describe({turn:1,effects:r.effects}).sides[side][0].label,/Festin maudit.*3 t/);
 }
 r=run(r.player,r.enemy,'light',r.effects,2,'light');
 assert.equal(r.details.player.damage,r.details.enemy.damage);
 assert.equal(C.combatStats(h('valentina'),{},C.penaltyFor(r.effects.player,3)).constitution,60);
 r=run(r.player,r.enemy,'idle',r.effects,3);r=run(r.player,r.enemy,'idle',r.effects,4);
 assert.equal(r.effects.player.cursedFeast,null);assert.equal(r.effects.enemy.cursedFeast,null);
});
test('Festin maudit is unavoidable even on dodge, relaunch refreshes, never stacks, Coupe-faim does not stop it',()=>{
 let r=run(h('valentina'),h('epeiste',1000,100,100),'special',{player:{buffBlock:dur(1,9)},enemy:{intangible:dur(1,4)}},1);
 assert.equal(r.details.player.dodged,true);
 assert.deepEqual(r.effects.player.cursedFeast,dur());assert.deepEqual(r.effects.enemy.cursedFeast,dur());
 r=run(r.player,r.enemy,'special',r.effects,3);
 assert.deepEqual(r.effects.player.cursedFeast,dur(2,6));assert.deepEqual(r.effects.enemy.cursedFeast,dur(2,6));assert.equal(C.penaltyFor(r.effects.enemy,4).constitution,.4);
});
test('Détox independently protects each owner, and Détox/Restauration can cleanse the shared malus independently',()=>{
 const block=run(h('valentina'),h('exorciste'),'special',{},1,'special');
 assert.deepEqual(block.effects.player.cursedFeast,dur());assert.equal(block.effects.enemy.cursedFeast,null);
 for(const id of ['exorciste','na_eun']){
  const r=run(h('epeiste'),h(id),'idle',{player:{cursedFeast:dur()},enemy:{cursedFeast:dur()}},2,'special');
  assert.equal(r.effects.enemy.cursedFeast,null,id);assert.deepEqual(r.effects.player.cursedFeast,dur());
 }
});
test('Festin maudit persists through saves and remains with its original owner after free relay',()=>{
 const d={activeWaifuId:'a',waifus:[{id:'a',...h('valentina')},{id:'b',...h('epeiste')}],tower:{combat:{turn:1,usedHeroIds:['a'],reserveEffects:[],effects:C.normalizeEffects(JSON.parse(JSON.stringify({player:{cursedFeast:dur()},enemy:{cursedFeast:dur()}})))},event:{state:'fighting',enemy:h('valentina')}}};
 R.switchTo(d,'b',()=>true);assert.equal(d.tower.combat.effects.player.cursedFeast,null);assert.deepEqual(R.reserveEffect(d,'a').cursedFeast,dur());assert.deepEqual(d.tower.combat.effects.enemy.cursedFeast,dur());
 R.finishTurn(d,2);R.finishTurn(d,3);R.finishTurn(d,4);assert.equal(R.reserveEffect(d,'a').cursedFeast,null);
});
test('enemy Valentina also applies both maluses and AUTO considers Festin maudit and cleanses',()=>{
 const r=run(h('epeiste'),h('valentina'),'idle',{},1,'special');assert.deepEqual(r.effects.player.cursedFeast,dur());assert.deepEqual(r.effects.enemy.cursedFeast,dur());
 assert.equal(A.chooseAction(h('valentina'),h('epeiste'),1,{},()=>.4),'special');
 assert.equal(A.chooseAction(h('exorciste'),h('valentina'),2,{player:{cursedFeast:dur()}},()=>.4),'special');
});
