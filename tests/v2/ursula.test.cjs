const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const f of ['bonuses','combat','evolution','cast','traps','combat-ui','auto','relay','capture','i18n-dictionary'])require('../../v2/js/'+f+'.js');
const C=window.TDWCombat,E=window.BellymonEvolution,UI=window.BellymonCombatUI,R=window.BellymonRelay,A=window.BellymonAuto;
const h=(classId,hp=1000,maxHp=1000,force=100,rapidite=0)=>({classId,hp,maxHp,energy:100,stats:{force,rapidite,constitution:0}});
const run=(p,e,action='special',effects={},turn=1,enemyAction='idle',rng=()=>.99)=>C.resolveTurn(p,e,action,{},rng,{turn,effects,enemyAction});
const dur=(startTurn=1,expiresTurn=9)=>({startTurn,expiresTurn});
test('Ursula has Sorcière profile, an offensive ×1.5 special costing 5 EN and immediately strips buffs for three following turns',()=>{
 for(let level=1;level<=100;level++)assert.deepEqual(E.characterStats('ursula',level),E.characterStats('occultiste',level));
 const fx={enemy:{mirror:dur(),mistClone:{...dur(),hp:100,maxHp:100},restoration:{...dur(),nextTickAt:0,carry:0},intangible:dur(),powerGain:{...dur(),amount:20,link:'pair'},swordCons:true},player:{powerLoss:{...dur(),amount:20,link:'pair'}}};
 let r=run(h('ursula'),h('epeiste'), 'special',fx);
 assert.equal(r.details.player.dodged,true);assert.equal(r.player.energy,95);
 for(const key of ['mirror','mistClone','restoration','intangible','powerGain'])assert.equal(r.effects.enemy[key],null,key);
 assert.equal(r.effects.player.powerLoss,null);
 assert.equal(r.effects.enemy.swordCons,true);
 assert.deepEqual(r.effects.enemy.buffBlock,{startTurn:1,expiresTurn:4});
 assert.match(UI.describe({turn:1,effects:r.effects}).sides.enemy.map(x=>x.label).join(' '),/Coupe-faim.*3 t/);
 r=run(h('ursula'),h('epeiste'));assert.equal(r.details.player.damage,150);
});
test('all timed bonuses remain blocked, instant heal and ordinary defense still work; relaunch renews and expiry restores eligibility',()=>{
 const block={enemy:{buffBlock:dur(1,4)}};
 for(const [id,key] of [['spectre','intangible'],['nemesis','mirror'],['rina','mistClone'],['na_eun','restoration'],['envouteuse','powerGain']]){
  // Restauration has a separate immediate cleanse; give it a second malus and select that instead.
  const fx=structuredClone(block);
  if(id==='na_eun')fx.enemy.swordCons=true;
  const r=run(h('ursula'),h(id),'idle',fx,2,'special',()=>0);
  assert.equal(r.effects.enemy[key],null,id);
  if(id==='envouteuse')assert.equal(r.effects.player.powerLoss,null);
 }
 let r=run(h('ursula'),h('pretresse',500,1000), 'idle',block,2,'special');
 assert.equal(r.enemy.hp,900);
 r=run(h('ursula'),h('nemesis'),'special',block,3,'idle');assert.deepEqual(r.effects.enemy.buffBlock,{startTurn:1,expiresTurn:6});
 r=run(h('ursula'),h('nemesis'),'idle',{enemy:{buffBlock:dur(1,4)}},4,'special');assert.equal(r.effects.enemy.buffBlock,null);assert.equal(r.effects.enemy.mirror,null);
 r=run(r.player,r.enemy,'idle',r.effects,5,'special');assert.ok(r.effects.enemy.mirror);
});
test('missing-HP passives show zero bonus and use base power only while blocked, then return',()=>{
 for(const id of ['paloma','quintina','sabrina']){
  const p=h(id,300,1000),e=h('epeiste');
  const fx={player:{buffBlock:dur(1,4)}};
  let r=run(p,e,'special',fx,2);
  assert.equal(r.details.player.scaling.bonus,0);assert.equal(r.details.player.damage,id==='paloma'?130:100);
  assert.match(UI.describe({turn:1,effects:fx},1,[],{player:p}).sides.player.map(x=>x.label).join(' '),/\+0 %.*Coupe-faim/);
  r=run(p,e,'special',{},5);assert.ok(r.details.player.scaling.bonus>0);
 }
});
test('Detox blocks and clears Coupe-faim, Restoration may clear it, and poison/maluses survive the strip',()=>{
 const blocked=run(h('ursula'),h('exorciste'),'special',{},1,'special');
 assert.equal(blocked.effects.enemy.buffBlock,null);assert.ok(blocked.effects.enemy.purification);
 for(const id of ['exorciste','na_eun']){
  const r=run(h('ursula'),h(id),'idle',{enemy:{buffBlock:dur(1,4)}},2,'special');
  assert.equal(r.effects.enemy.buffBlock,null,id);
  assert.ok(r.effects.enemy[id==='exorciste'?'purification':'restoration']);
 }
 const r=run(h('ursula'),h('epeiste'),'special',{enemy:{poison:dur(2,4),ruptureMark:true}},1);
 assert.ok(r.effects.enemy.poison);assert.equal(r.effects.enemy.ruptureMark,true);
});
test('Coupe-faim follows its owner into reserve, expires, and cancels paired power transfer across owners',()=>{
 const d={activeWaifuId:'b',waifus:[{id:'a',...h('epeiste')},{id:'b',...h('ursula')}],tower:{combat:{turn:1,usedHeroIds:['a','b'],reserveEffects:[{heroId:'a',effect:{buffBlock:dur(1,4),powerLoss:{...dur(),amount:20,link:'old'}}}],effects:C.normalizeEffects()},event:{state:'fighting',enemy:h('ursula')}}};
 const norm=C.normalizeEffects(JSON.parse(JSON.stringify({player:{buffBlock:dur(1,4)}})),2);assert.deepEqual(norm.player.buffBlock,dur(1,4));
 R.finishTurn(d,2);assert.equal(R.reserveEffect(d,'a').powerLoss,null);assert.ok(R.reserveEffect(d,'a').buffBlock);
 R.finishTurn(d,4);assert.equal(R.reserveEffect(d,'a').buffBlock,null);
});
test('enemy Ursula suppresses player buffs and AUTO selects Coupe-faim and defensive purification appropriately',()=>{
 const r=run(h('paloma',400,1000),h('ursula'),'special',{},1,'special');
 assert.ok(r.effects.player.buffBlock);assert.equal(r.enemy.energy,95);
 assert.equal(A.chooseAction(h('ursula'),h('epeiste'),1,{},()=>.4),'special');
 assert.equal(A.chooseAction(h('exorciste'),h('ursula'),2,{player:{buffBlock:dur(1,4)}},()=>.4),'special');
});
