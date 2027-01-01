const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const f of ['bonuses','combat','traps','combat-ui','auto'])require('../../v2/js/'+f+'.js');
const C=window.TDWCombat, A=window.BellymonAuto, UI=window.BellymonCombatUI;
const fighter=(classId,hp=100,maxHp=100,force=100,rapidite=0)=>({classId,hp,maxHp,energy:100,stats:{force,rapidite,constitution:0}});
const idle=()=>.99;
const resolve=(p,e,action='special',effects={},turn=1,enemyAction='idle',rng=idle)=>C.resolveTurn(p,e,action,{},rng,{turn,effects,enemyAction});
const fresh=()=>C.normalizeEffects();
test('Acharnement: ×1.3 to ×2.6, costs 5 EN',()=>{
 for(const [hp,expected] of [[100,130],[75,163],[50,195],[25,228],[1,259]]){
  const r=resolve(fighter('paloma',hp),fighter('epeiste',1000,1000));assert.equal(r.details.player.damage,expected);assert.equal(r.player.hp,hp);assert.equal(r.player.energy,95);
 }
});
test('Sacrifice: capped ×2, actual damage, stops at half HP',()=>{
 for(const [hp,dmg,after] of [[100,100,90],[75,150,60],[55,190,50],[50,200,50],[25,200,25]]){
  const r=resolve(fighter('quintina',hp),fighter('epeiste',1000,1000));assert.equal(r.details.player.damage,dmg);assert.equal(r.player.hp,after);
 }
 const r=resolve(fighter('quintina'),fighter('epeiste',20,1000));assert.equal(r.player.hp,98);
});
test('Rupture: first hit unboosted, persists, only special boosted, purification dispels and blocks',()=>{
 const first=resolve(fighter('mei'),fighter('epeiste',1000,1000));assert.equal(first.details.player.damage,100);assert.equal(first.effects.enemy.ruptureMark,true);
 const next=resolve(first.player,first.enemy,'special',first.effects,15);assert.equal(next.details.player.damage,170);
 const ordinary=resolve(first.player,first.enemy,'light',first.effects,15);assert.equal(ordinary.details.player.damage,100);
 const dodge=resolve(fighter('mei'),fighter('epeiste',1000,1000,100,100),'special',{},1,'idle',()=>0);assert.equal(dodge.details.player.dodged,true);assert.equal(dodge.effects.enemy.ruptureMark,true);
 const purified=resolve(fighter('mei'),fighter('exorciste',1000,1000),'special',first.effects,2,'special');assert.equal(purified.details.player.damage,100);assert.equal(purified.effects.enemy.ruptureMark,false);
});
test('Restauration: removes precisely one malus, active seconds at 1%, refreshes without stacking, no resurrection',()=>{
 const fx=fresh();fx.player.ruptureMark=true;fx.player.swordCons=true;
 const start=resolve(fighter('na_eun',20,100),fighter('epeiste'), 'special',fx);assert.equal(start.player.hp,20);assert.equal([start.effects.player.ruptureMark,start.effects.player.swordCons].filter(Boolean).length,1);
 let effects=start.effects,p=start.player,e=start.enemy;
 for(let i=0;i<=15;i++){effects=C.tickTimedEffects(effects,p,e,i*1000+1000,2).effects;}
 assert.equal(p.hp,35);
 const renew=resolve(p,e,'special',effects,2);assert.equal(renew.effects.player.restoration.expiresTurn,5);
 const next=C.tickTimedEffects(renew.effects,renew.player,renew.enemy,18000,3);assert.ok(next.effects.player.restoration);
 const ko=fighter('na_eun',0);C.tickTimedEffects(renew.effects,ko,e,20000,3);assert.equal(ko.hp,0);
 const little=fighter('na_eun',10,66);let small=resolve(little,e,'special').effects;for(let i=0;i<=100;i++)small=C.tickTimedEffects(small,little,e,i*1000+1000,2).effects;assert.equal(little.hp,66);
});
test('Clone de brume: capacity 70%, available from activation, surplus, expiry, no renewal',()=>{
 const first=resolve(fighter('rina'),fighter('epeiste',1000,1000,40),'special',{},1,'light');assert.equal(first.player.hp,100);assert.equal(first.effects.player.mistClone.hp,30);assert.equal(C.canUseSpecial(first.player,95,2,first.effects.player),false);
 const second=resolve(first.player,first.enemy,'idle',first.effects,2,'light');assert.equal(second.player.hp,90);assert.equal(second.effects.player.mistClone,null);
 const noAttack=resolve(fighter('rina'),fighter('epeiste'), 'special');const expiry=resolve(noAttack.player,noAttack.enemy,'idle',noAttack.effects,3);assert.equal(expiry.effects.player.mistClone,null);
});
test('Transpercement: plain ×1.5, shatters shield and half damage, not other effects or on dodge',()=>{
 const p=fighter('olivia'),e=fighter('epeiste',1000,1000);
 assert.equal(resolve(p,e).details.player.damage,150);
 const fx=fresh();fx.enemy.mirror={startTurn:1,expiresTurn:5};fx.enemy.purification={startTurn:1,expiresTurn:5};
 let r=resolve(p,e,'special',fx);assert.equal(r.details.player.damage,75);assert.equal(r.effects.enemy.mirror,null);assert.ok(r.effects.enemy.purification);assert.equal(r.player.hp,100);
 const miss=resolve(p,fighter('epeiste',1000,1000,100,100),'special',fx,1,'idle',()=>0);assert.equal(miss.details.player.dodged,true);assert.ok(miss.effects.enemy.mirror);
 const clone=fresh();clone.enemy.mistClone={startTurn:1,expiresTurn:3,hp:70,maxHp:70};r=resolve(p,e,'special',clone);assert.equal(r.details.player.damage,75);assert.equal(r.effects.enemy.mistClone,null);assert.equal(r.enemy.hp,925);
});
test('new effects normalize from saved state and surface in UI; AUTO can select all six specials',()=>{
 const fx=fresh();fx.player.ruptureMark=true;fx.player.restoration={startTurn:2,expiresTurn:4,nextTickAt:1000,carry:10};fx.enemy.mistClone={startTurn:1,expiresTurn:3,hp:70,maxHp:70};
 assert.deepEqual(C.normalizeEffects(JSON.parse(JSON.stringify(fx)),2),fx);
 assert.equal(UI.describe({turn:1,effects:fx}).count,3);
 for(const id of ['mei','na_eun','olivia','paloma','quintina','rina'])assert.equal(A.chooseAction(fighter(id,40),fighter('epeiste'),1,{},()=>0),'special');
});
test('Restauration: 45 active seconds across three full turns, expiration, pause and x4',()=>{
 const p=fighter('na_eun',10,100),e=fighter('epeiste',1000,1000);let r=resolve(p,e);let clock=1000;
 for(let turn=2;turn<=4;turn++){
   // Initialize the countdown once, then tick exactly fifteen seconds.
   r.effects=C.tickTimedEffects(r.effects,r.player,r.enemy,clock,turn).effects;
   for(let j=0;j<15;j++){clock+=1000;r.effects=C.tickTimedEffects(r.effects,r.player,r.enemy,clock,turn).effects;}
   r=resolve(r.player,r.enemy,'idle',r.effects,turn);
 }
 assert.equal(r.player.hp,55);assert.equal(r.effects.player.restoration,null);
 const rr=resolve(fighter('na_eun',10,100),e);
 let f=C.tickTimedEffects(rr.effects,rr.player,rr.enemy,1000,2,250).effects;
 f=C.tickTimedEffects(f,rr.player,rr.enemy,1250,2,250).effects;assert.equal(rr.player.hp,11);
 f.player.restoration.nextTickAt=0; // same reset as hidden tab and reload
 f=C.tickTimedEffects(f,rr.player,rr.enemy,50000,2,250).effects;assert.equal(rr.player.hp,11);
 C.tickTimedEffects(f,rr.player,rr.enemy,50250,2,250);assert.equal(rr.player.hp,12);
});
test('existing maluses and clone interactions remain independent; blood curse affects new offensive skills',()=>{
 const fx=fresh();fx.player.powerLoss={startTurn:1,expiresTurn:5,amount:20};fx.enemy.powerGain={startTurn:1,expiresTurn:5,amount:20};
 const heal=resolve(fighter('na_eun',10),fighter('epeiste',1000,1000),'special',fx);assert.equal(heal.effects.player.powerLoss,null);assert.equal(heal.effects.enemy.powerGain,null);
 const protectedFx=fresh();protectedFx.enemy.intangible={startTurn:1,expiresTurn:3};
 const intangible=resolve(fighter('olivia'),fighter('spectre',1000,1000),'special',protectedFx);assert.equal(intangible.details.player.dodged,true);assert.ok(intangible.effects.enemy.intangible);
 const curse=fresh();curse.player.bloodCurse={startTurn:1,expiresTurn:3};
 const r=resolve(fighter('paloma'),fighter('epeiste',1000,1000),'special',curse);assert.equal(r.player.hp,90);
 const mirror=resolve(fighter('epeiste',100,100,100),fighter('rina'),'light',{},1,'special');assert.equal(mirror.enemy.hp,70);assert.equal(mirror.effects.enemy.mistClone,null);
});

test('AUTO follows the swapped skills without changing selection rules',()=>{
 const enemy=fighter('epeiste');
 assert.equal(A.chooseAction(fighter('paloma'),enemy,1,{},()=>.4),'special');
 assert.equal(A.chooseAction(fighter('quintina'),enemy,1,{},()=>.4),'heavy');
 assert.equal(A.chooseAction(fighter('quintina',75),enemy,1,{},()=>.4),'special');
});
test('opponents use the exact same permuted mechanics, including recoil only for Quintina',()=>{
 for(const [id,power,recoil] of [['quintina',1.5,15],['paloma',1.625,0]]){
  const r=resolve(fighter('epeiste',1000,1000),fighter(id,75), 'idle',{},1,'special');
  assert.equal(r.details.enemy.damage,Math.round(power*100));assert.equal(r.enemy.hp,75-recoil);
 }
});
