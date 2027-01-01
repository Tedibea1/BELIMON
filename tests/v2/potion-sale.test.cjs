const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
require('../../v2/js/shop.js');
const S=window.BellymonShop;
const data=()=>({food:{small:12,large:4},potions:{petite:5,grande:3,supreme:2},renaissances:8,tower:{floor:1,room:'rest',event:null}});
test('prices round 80% of steak purchase prices; no gigot payouts or renaissance multiplier',()=>{
 assert.deepEqual(S.TYPES.map(S.salePrice),[7,12,17]);
 for(const type of S.TYPES)assert.ok(S.salePrice(type)<S.POTIONS[type].small);
 const d=data();const r=S.sell(d,'petite',3,21);assert.equal(r.price,21);assert.equal(r.owned,2);
 assert.deepEqual(d.food,{small:33,large:4});assert.deepEqual(d.potions,{petite:2,grande:3,supreme:2});assert.equal(d.renaissances,8);
});
test('purchased with gigots, sold only for steaks',()=>{
 const d=data();S.buy(d,'petite','large');S.sell(d,'petite',1,7);assert.deepEqual(d.food,{small:19,large:1});assert.equal(d.potions.petite,5);
});
test('invalid quantity, stock, price, location, combat and overflow are rejected atomically',()=>{
 for(const [type,quantity,price,prepare] of [
 ['unknown',1,7,()=>{}],['petite',0,0,()=>{}],['petite',-1,-7,()=>{}],['petite',1.5,10,()=>{}],
 ['petite',6,42,()=>{}],['petite',1,8,()=>{}],['petite',1,7,d=>d.tower.floor=2],
 ['petite',1,7,d=>d.tower.event={state:'fighting'}],['petite',1,7,d=>d.tower.event={state:'awaiting_switch'}],
 ['petite',1,7,d=>d.food.small=Number.MAX_SAFE_INTEGER],['petite',1,7,d=>delete d.potions]]){
  const d=data();prepare(d);const before=structuredClone(d);assert.throws(()=>S.sell(d,type,quantity,price));assert.deepEqual(d,before);
 }
});
