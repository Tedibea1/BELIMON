/* BELLYMON V5 — butins deterministes et attribution atomique avec la sauvegarde.
   Module pur: aucune dependance DOM / temps / navigateur.
   Le bonus de collection est de +1 niveau (= +2 statistiques) pour toutes les waifus.
*/
(() => {
  'use strict';
  const BONUS_KEYS=Object.freeze(['force','rapidite','constitution']);
  const validAmount=v=>Number.isSafeInteger(v)&&v>=0;
  function scaleFood(food,multiplier){
    if(!Number.isSafeInteger(multiplier)||multiplier<1)throw Error('Multiplicateur de butin invalide');
    const scaled={small:food.small*multiplier,large:food.large*multiplier};
    if(!validAmount(scaled.small)||!validAmount(scaled.large))throw Error('Limite de nombre depassee');
    return scaled;
  }
  function combatReward(level,multiplier=1){
    if(!Number.isSafeInteger(level)||level<1||level>100)throw Error('Niveau de butin invalide');
    return {food:scaleFood({small:2*level,large:0},multiplier),bonus:null};
  }
  function chestReward(random=Math.random,multiplier=1){
    // Tirage 1: type de nourriture (60% petits, 40% gros).
    const small=random()<.60;
    const food=small?{small:2+Math.floor(random()*3),large:0}:
                     {small:0,large:1+Math.floor(random()*2)};
    // Tirage independant: 25% de chance de bonus permanent.
    const bonus=random()<.25?BONUS_KEYS[Math.floor(random()*3)]:null;
    return {food:scaleFood(food,multiplier),bonus};
  }
  function isReward(reward){
    return !!(reward&&typeof reward==='object'&&!Array.isArray(reward)&&
      reward.food&&typeof reward.food==='object'&&
      validAmount(reward.food.small)&&validAmount(reward.food.large)&&
      (reward.bonus===null||BONUS_KEYS.includes(reward.bonus)));
  }
  function grant(data,reward){
    if(!isReward(reward))throw Error('Butin incorrect');
    const oldFood=data.food;
    if(!oldFood || !validAmount(oldFood.small) || !validAmount(oldFood.large))throw Error('Inventaire de nourriture incorrect');
    if(!data.bonuses)throw Error('Bonus de collection incorrects');
    for(const kind of ['small','large']){
      if(!Number.isSafeInteger(oldFood[kind]+reward.food[kind]))throw Error('Limite de nombre depassee');
    }
    if(reward.bonus && (!validAmount(data.bonuses[reward.bonus]) || !Number.isSafeInteger(data.bonuses[reward.bonus]+1)))throw Error('Limite de bonus depassee');
    oldFood.small+=reward.food.small;
    oldFood.large+=reward.food.large;
    if(reward.bonus)data.bonuses[reward.bonus]+=1;
  }
  window.BellymonRewards=Object.freeze({BONUS_KEYS,combatReward,chestReward,isReward,grant});
})();
