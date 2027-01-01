const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const name of ['hospital','waifu-sale'])require('../../v2/js/'+name+'.js');
const S=window.BellymonWaifuSale;
const h=(id,level,hp=100,injuredUntil=0)=>({id,classId:'epeiste',level,hp,maxHp:100,energy:100,injuredUntil});
const data=()=>({waifus:[h('a',1),h('b',10),h('c',100,0)],activeWaifuId:'a',food:{small:12,large:4},potions:{petite:1},bonuses:{force:6,rapidite:1,constitution:3},renaissances:8,tower:{floor:10,room:'rest',event:null,combat:null},hospital:{slots:[]}});
test('price is five steaks per current level, no renaissance multiplier; sale only removes selected ID',()=>{
 for(const level of [1,10,20,100])assert.equal(S.price(level),level*5);
 assert.equal(S.price(0),null);assert.equal(S.price(101),null);
 const d=data();const baseline=structuredClone(d);
 const result=S.apply(d,'b',50);
 assert.equal(result.price,50);assert.equal(d.food.small,62);assert.equal(d.food.large,4);
 assert.deepEqual(d.waifus,[baseline.waifus[0],baseline.waifus[2]]);assert.equal(d.activeWaifuId,'a');
 assert.deepEqual(d.potions,baseline.potions);assert.deepEqual(d.bonuses,baseline.bonuses);assert.equal(d.renaissances,8);assert.deepEqual(d.tower,baseline.tower);
 assert.throws(()=>S.apply(d,'b',50));assert.equal(d.food.small,62);
});
test('active sale selects highest-level available replacement and frees sold hospital bed',()=>{
 const d=data();d.waifus[0].injuredUntil=9;d.hospital.slots=[{heroId:'a',readyAt:9}];
 S.apply(d,'a',5);assert.equal(d.activeWaifuId,'b');assert.deepEqual(d.hospital.slots,[]);
 assert.equal(d.food.small,17);
 const allKO=data();allKO.waifus[1].hp=0;S.apply(allKO,'a',5);assert.equal(allKO.activeWaifuId,'c'); // still possible to heal
});
test('last waifu, active fight, forced relay, pending captured hero, stale confirmation and overflow are rejected without mutation',()=>{
 for(const prepare of [
  d=>{d.waifus=d.waifus.slice(0,1);},
  d=>{d.tower.event={type:'combat',state:'fighting'};},
  d=>{d.tower.event={type:'combat',state:'awaiting_switch'};},
  d=>{d.tower.event={type:'combat',state:'captured',capturedWaifuId:'a'};},
  d=>{d.waifus[0].level=2;},
  d=>{d.food.small=Number.MAX_SAFE_INTEGER;}
 ]){
  const d=data();prepare(d);const before=structuredClone(d);
  assert.throws(()=>S.apply(d,'a',5));assert.deepEqual(d,before);
 }
});
test('after victory, sale clears obsolete participant references without changing the last turn report',()=>{
 const d=data();d.tower.event={type:'combat',state:'won'};
 const report={turn:2,player:{name:'A'},enemy:{name:'E'}};
 d.tower.combat={turn:2,usedHeroIds:['a','b','c'],knockedOutIds:['c'],reserveEffects:[{heroId:'b',effect:{x:1}},{heroId:'c',effect:{x:2}}],turnReport:report};
 S.apply(d,'a',5);assert.equal(d.activeWaifuId,'b');assert.deepEqual(d.tower.combat.usedHeroIds,['b','c']);assert.deepEqual(d.tower.combat.reserveEffects,[{heroId:'c',effect:{x:2}}]);assert.deepEqual(d.tower.combat.turnReport,report);
 S.apply(d,'c',500);assert.deepEqual(d.tower.combat.knockedOutIds,[]);assert.deepEqual(d.tower.combat.usedHeroIds,['b']);assert.deepEqual(d.tower.combat.reserveEffects,[]);
});
test('batch sale sums selected levels exactly and is atomic if one selection is invalid or all are selected',()=>{
 let d=data();assert.equal(S.plan(d,['a','b']).price,55);
 assert.equal(S.apply(d,['a','b'],55).price,55);assert.equal(d.food.small,67);assert.deepEqual(d.waifus.map(x=>x.id),['c']);assert.equal(d.activeWaifuId,'c');
 for(const ids of [['a','b','c'],['a','missing'],['a','a'],[]]){
  d=data();const before=structuredClone(d);
  assert.throws(()=>S.apply(d,ids,55));assert.deepEqual(d,before);
 }
});
