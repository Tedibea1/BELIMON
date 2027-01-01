/* Vente de personnages de collection : prix fixe, transaction atomique. */
(()=>{
  'use strict';
  const H=window.BellymonHospital;
  const price=level=>Number.isSafeInteger(level)&&level>=1&&level<=100?5*level:null;
  function plan(data,selection){
    const ids=typeof selection==='string'?[selection]:Array.isArray(selection)?[...selection]:[];
    const fail=(reason,total=0)=>({allowed:false,reason,price:total,ids});
    if(!ids.length)return fail('Sélectionne au moins une waifu.');
    if(new Set(ids).size!==ids.length)return fail('Sélection de waifus invalide.');
    const heroes=ids.map(id=>data?.waifus?.find(h=>h.id===id));
    if(heroes.some(h=>!h||price(h.level)===null))return fail('Waifu introuvable.');
    const total=heroes.reduce((sum,h)=>sum+price(h.level),0);
    if(!Number.isSafeInteger(total))return fail('Prix de vente invalide.');
    if(data.waifus.length<=ids.length)return fail('Tu dois conserver au moins une waifu.',total);
    const event=data.tower?.event;
    if(['fighting','awaiting_switch'].includes(event?.state))return fail('Vente indisponible pendant un combat.',total);
    if(event?.state==='captured'&&ids.includes(event.capturedWaifuId))return fail('Termine cet événement avant de vendre la waifu capturée.',total);
    if(!Number.isSafeInteger(data.food?.small)||data.food.small<0||!Number.isSafeInteger(data.food.small+total))
      return fail('Stock de steaks plein.',total);
    return {allowed:true,reason:'',price:total,ids};
  }
  function apply(data,selection,expectedPrice){
    const offer=plan(data,selection);
    if(!offer.allowed)throw Error(offer.reason);
    if(offer.price!==expectedPrice)throw Error('Le prix de vente a changé. Vérifie la sélection.');
    const removed=new Set(offer.ids);
    const remaining=data.waifus.filter(h=>!removed.has(h.id));
    if(removed.has(data.activeWaifuId)){
      const sorted=[...remaining].sort((a,b)=>b.level-a.level);
      // Même priorité que la sélection actuelle : disponible et de niveau le plus élevé.
      data.activeWaifuId=(sorted.find(h=>h.hp>0&&!(h.injuredUntil>0)&&!data.hospital?.slots?.some(s=>s.heroId===h.id))||sorted[0]).id;
    }
    for(const id of offer.ids)H.remove(data,id);
    data.waifus=remaining;
    // Un événement terminé garde son rapport, mais ne doit pas référencer une
    // combattante vendue dans ses identifiants techniques.
    const battle=data.tower?.combat;
    if(battle){
      for(const field of ['usedHeroIds','knockedOutIds'])if(Array.isArray(battle[field]))battle[field]=battle[field].filter(id=>!removed.has(id));
      if(Array.isArray(battle.reserveEffects))battle.reserveEffects=battle.reserveEffects.filter(row=>!removed.has(row.heroId)&&row.heroId!==data.activeWaifuId);
    }
    data.food.small+=offer.price;
    return {price:offer.price,ids:offer.ids};
  }
  window.BellymonWaifuSale=Object.freeze({price,plan,apply});
})();
