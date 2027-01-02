const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const f of ['bonuses','combat','evolution','cast','traps','combat-ui','auto','relay','capture','i18n-dictionary'])require('../../v2/js/'+f+'.js');
const C=window.TDWCombat,E=window.BellymonEvolution,UI=window.BellymonCombatUI,R=window.BellymonRelay,A=window.BellymonAuto;
const h=(classId,hp=500,force=100,rapidite=0)=>({classId,hp,maxHp:1000,energy:100,stats:{force,rapidite,constitution:0}});
const run=(p,e,a='special',fx={},t=1,ea='idle',rng=()=>.99)=>C.resolveTurn(p,e,a,{},rng,{turn:t,effects:fx,enemyAction:ea});
const dur=(startTurn=2,expiresTurn=4)=>({startTurn,expiresTurn});
const pair=(start=2,end=4)=>({player:{inversion:dur(start,end)},enemy:{inversion:dur(start,end)}});
test('Wendy Sorcière: attack ×1.3, both linked for next three full turns, recast heals and refreshes, never stacks',()=>{
 assert.deepEqual(E.characterStats('wendy',1),E.characterStats('occultiste',1));
 let r=run(h('wendy'),h('epeiste'));assert.equal(r.enemy.hp,370);assert.equal(r.player.energy,95);
 for(const side of ['player','enemy']){assert.deepEqual(r.effects[side].inversion,dur());assert.match(UI.describe({turn:1,effects:r.effects}).sides[side][0].label,/Shot de tequila.*3 t/);}
 r=run(r.player,r.enemy,'light',r.effects,2,'light');assert.equal(r.player.hp,600);assert.equal(r.enemy.hp,470);assert.equal(r.details.player.damage,0);assert.equal(r.details.player.targetHeal,100);
 r=run(r.player,r.enemy,'special',r.effects,3);assert.equal(r.enemy.hp,600);assert.deepEqual(r.effects.player.inversion,dur(2,6));assert.deepEqual(r.effects.enemy.inversion,dur(2,6));
 r=run(r.player,r.enemy,'idle',r.effects,6);assert.equal(r.effects.player.inversion,null);assert.equal(r.effects.enemy.inversion,null);
});
test('self healing becomes full damage, even at full health; initial damage is not inverted, both sides and KO',()=>{
 let r=run(h('pretresse',1000),h('pretresse',1000),'special',pair(),2,'special');
 assert.equal(r.player.hp,600);assert.equal(r.enemy.hp,600);
 r=run(h('pretresse',100),h('wendy'),'special',pair(),2);assert.equal(r.player.hp,0);assert.equal(r.result,'lost');
 r=run(h('epeiste'),h('wendy'),'idle',{},1,'special');assert.equal(r.player.hp,370);assert.deepEqual(r.effects.enemy.inversion,dur());
});
test('linked removal on either side: Detox, Coupe-faim, Restoration; Detox and buff-block prevent both',()=>{
 for(const id of ['exorciste','ursula','na_eun']){
  for(const flip of [false,true]){
   const r=flip?run(h('wendy'),h(id),'idle',pair(),2,'special'):run(h(id),h('wendy'),'special',pair(),2);
   assert.equal(r.effects.player.inversion,null,id);assert.equal(r.effects.enemy.inversion,null,id);
  }
 }
 assert.equal(run(h('wendy'),h('exorciste'),'special',{},1,'special').effects.player.inversion,null);
 assert.equal(run(h('wendy'),h('epeiste'),'special',{player:{buffBlock:dur(1,4)}}).effects.enemy.inversion,null);
 assert.equal(C.normalizeEffects({player:{inversion:dur()}}).player.inversion,null);
});
test('Intoxication heals instead, Restoration damages; fatigue still ends exhausted fight',()=>{
 const fx=pair();fx.player.poison=dur();fx.enemy.restoration={...dur(),nextTickAt:1,carry:0};
 const r=run(h('wendy'),h('epeiste'),'idle',fx,2);
 assert.equal(r.player.hp,550);
 const t=C.tickTimedEffects(r.effects,r.player,r.enemy,1000,3);
 assert.equal(r.enemy.hp,490);assert.equal(t.changes.restoration.enemy,-10);
 const p=h('wendy'),e=h('epeiste');p.energy=e.energy=0;
 const f=run(p,e,'idle',pair(),2);assert.equal(f.player.hp,485);assert.equal(f.enemy.hp,485);
});
test('linked status remains on both active sides after free relay, not the outgoing reserve, and save reload',()=>{
 const d={activeWaifuId:'a',waifus:[{id:'a',...h('wendy')},{id:'b',...h('epeiste')}],tower:{combat:{turn:1,usedHeroIds:['a'],reserveEffects:[],effects:C.normalizeEffects(JSON.parse(JSON.stringify(pair())))},event:{state:'fighting',enemy:h('wendy')}}};
 R.switchTo(d,'b',()=>true);assert.deepEqual(d.tower.combat.effects.player.inversion,dur());assert.deepEqual(d.tower.combat.effects.enemy.inversion,dur());assert.equal(R.reserveEffect(d,'a').inversion,null);
 const r=run(d.waifus[1],d.tower.event.enemy,'light',d.tower.combat.effects,2,'light');assert.equal(r.player.hp,600);assert.equal(r.enemy.hp,600);
});
test('inverted attacks heal after defense, do not consume clone HP or reflect, and life steal reverses its self heal',()=>{
 const fx=pair();fx.enemy.mistClone={...dur(),hp:700,maxHp:700};fx.enemy.mirror=dur();
 const r=run(h('vampire'),h('epeiste'),'special',fx,2,'defend');
 assert.equal(r.enemy.hp,575);assert.equal(r.effects.enemy.mistClone.hp,700);assert.equal(r.player.hp,474);
 assert.equal(r.details.player.targetHeal,75);assert.equal(r.details.player.damage,0);
});
test('both status indicators clear after counter; capture failure follows inversion and ordinary fatigue cannot stall',()=>{
 const r=run(h('ursula'),h('wendy'),'special',pair(),2,'light');
 assert.equal(r.effects.player.inversion,null);assert.equal(r.effects.enemy.inversion,null);
 assert.equal(UI.describe({turn:2,effects:r.effects}).sides.player.some(x=>x.label.includes('Shot de tequila')),false);
 const cap=window.BellymonCapture.attempt(h('wendy'),h('epeiste'),{},()=>.99,{turn:2,effects:pair(),enemyAction:'light'});
 assert.equal(cap.success,false);assert.equal(cap.player.hp,600);assert.equal(cap.player.energy,98);
 assert.equal(A.chooseAction(h('wendy'),h('epeiste'),2,pair(),()=>.4),'defend');
 assert.equal(A.chooseAction(h('exorciste'),h('wendy'),2,pair(),()=>.4),'special');
});
