/* BELLYMON V12 — représentation lisible des effets de combat.
   Aucune règle modifiée ici : les effets proviennent du moteur de combat et des pièges. */
(() => {
 'use strict';
 const C=window.TDWCombat, T=window.BellymonTraps;
 const fmt=(n,digits=1)=>String(Math.round(n*10**digits)/10**digits).replace('.',',');
 function scaleText(scaling){return `+${fmt(scaling.bonus*100)} % (Force ×${fmt(scaling.power,3)})`;}
 function describe(battle={},floor=1,traps=[],fighters={}){
   const nextTurn=(Number.isInteger(battle.turn)?battle.turn:0)+1;
   const effects=C.normalizeEffects(battle.effects,nextTurn);
   const sides={player:[],enemy:[]};
   for(const key of ['player','enemy']){
     const fx=effects[key],hero=fighters[key];
     const scaling=hero?.hp>0?C.missingHpScaling(hero,fx,nextTurn):null;
     if(scaling){
       const name=C.SPECIALS[hero.classId].name;
       sides[key].push({icon:'🔥',label:`${name} : +${fmt(scaling.bonus*100)} %`,
         detail:`${name} : bonus de PV manquants ${scaleText(scaling)} sur toutes les attaques (coefficient affiché : spéciale). Recalculé au moment de l’attaque.`,
         kind:'passive-power'});
     }
     if(fx.swordCons) sides[key].push({icon:'🛡️',label:'CONS −15 %',detail:'Brochette : Constitution −15 % jusqu’à la fin du combat.',kind:'debuff'});
     if(fx.curse && nextTurn<=fx.curse.expiresTurn){
       const remaining=fx.curse.expiresTurn-nextTurn+1;
       const percent=fx.curse.percent;
       sides[key].push({icon:'🔮',label:`Stats −${percent}% · ${remaining} t.`,detail:`Indigestion : Force, Rapidité et Constitution −${percent} % actuellement, progression de 2 % par seconde de combat active (maximum −50 %). Encore ${remaining} tour${remaining>1?'s':''} ; relancer le sort renouvelle la durée sans cumuler ni réinitialiser le malus.`,kind:'debuff'});
     }
     if(fx.siphon && nextTurn<=fx.siphon.expiresTurn){
       const remaining=fx.siphon.expiresTurn-nextTurn+1;
       sides[key].push({icon:'⚡',label:`Digestion lente · ${remaining} t.`,detail:`Digestion lente : −3 énergies par seconde active, pendant encore ${remaining} tour${remaining>1?'s':''}.`,kind:'debuff'});
     }
     function addTimed(field,icon,label,detail,kind){
       const t=fx[field];if(!t||nextTurn<t.startTurn||nextTurn>t.expiresTurn)return;
       const left=t.expiresTurn-nextTurn+1;
       sides[key].push({icon,label:`${label} · ${left} t.`,detail:`${detail} Encore ${left} tour${left>1?'s':''}.`,kind});
     }
     addTimed('intangible','👻','Intangible','Vapeur furtive : esquive garantie contre les attaques.', 'buff');
     addTimed('mirror','🪞','Couvercle 40 %','Couvercle : renvoie 40 % des dégâts réellement reçus.', 'buff');
     if(fx.ruptureMark)sides[key].push({icon:'🎯',label:'Marquée',detail:'Seconde portion : reçoit 70 % de dégâts supplémentaires de Seconde portion jusqu’à la fin du combat.',kind:'debuff'});
     addTimed('restoration','🌿','Restauration','Restauration : soigne 1 % des PV max par seconde active.','buff');
     addTimed('mistClone','🌫️',`Clone : ${fx.mistClone?.hp||0}/${fx.mistClone?.maxHp||0} PV`,'Clone de brume : absorbe les dégâts adverses jusqu’à sa destruction, le surplus atteint la lanceuse.','buff');
     if(fx.billBoost&&nextTurn>=fx.billBoost.startTurn&&nextTurn<=fx.billBoost.expiresTurn){
       const left=fx.billBoost.expiresTurn-nextTurn+1,percent=Math.round(C.billStatBonus(fx,nextTurn)*100);
       sides[key].push({icon:'🧂',label:`Addition salée : stats +${percent} % · ${left} t.`,detail:`Addition salée : +${percent} % FOR, RAP et CONS (+2 % par seconde active, maximum +50 %). Encore ${left} tour${left>1?'s':''}.`,kind:'buff'});
     }
     if(fx.billGain&&nextTurn>=fx.billGain.startTurn&&nextTurn<=fx.billGain.expiresTurn){
       const other=key==='player'?'enemy':'player',left=fx.billGain.expiresTurn-nextTurn+1;
       const percent=Math.round(C.billDamageBonus(fx,effects[other],nextTurn)*100);
       sides[key].push({icon:'🧾',label:`Addition salée : dégâts +${percent} % · ${left} t.`,detail:`Addition salée : +${percent} % de dégâts sur toutes les attaques contre la cible liée (maximum +100 %). Encore ${left} tour${left>1?'s':''}.`,kind:'buff'});
     }
     if(fx.surcharge&&nextTurn>=fx.surcharge.startTurn&&nextTurn<=fx.surcharge.expiresTurn){
       const percent=fx.surcharge.stacks*20,left=fx.surcharge.expiresTurn-nextTurn+1,bonus=C.surchargeBonus(fx,nextTurn);
       sides[key].push({icon:'💥',label:`Surcharge +${percent} % FOR · ${left} t.`,detail:`Surcharge : +${bonus} FOR, progression ${percent}/100 %. Chaque coup réussi ajoute 20 % de la Force initiale et renouvelle 3 tours ; KO technique à 100 %. Encore ${left} tour${left>1?'s':''}.`,kind:'buff'});
     }
     addTimed('mutualGaining','⚖️','Prise mutuelle','Prise mutuelle : chaque perte de PV est reproduite à 100 % sur l’autre combattante, sans boucle ; retirer un effet dissipe les deux.','shared');
     addTimed('inversion','🍹','Shot de tequila','Shot de tequila : dégâts et soins inversés à 100 % pour les deux combattantes ; retirer un effet dissipe les deux.','shared');
     addTimed('cursedFeast','🍽️','Festin maudit','Festin maudit : Constitution −40 %.','debuff');
     addTimed('buffBlock','🚫','Coupe-faim','Coupe-faim : bonus temporaires retirés et nouveaux bonus bloqués, y compris les bonus de PV manquants.','debuff');
     addTimed('poison','☠️','Intoxication','Météore Burger : perd 5 % des PV max à la fin de chaque tour.','debuff');
     addTimed('bloodCurse','🩸','Oursin','Oursin : malus impossible à esquiver, sauf avec Détox. Chaque attaque offensive coûte 10 % des PV max à son auteur.', 'debuff');
     addTimed('powerGain','🔮',`FOR +${fx.powerGain?.amount||0}`,'Voracité : transfert de 20 % de la Force ennemie au lancement, actif temporairement.', 'buff');
     addTimed('powerLoss','🔻',`FOR −${fx.powerLoss?.amount||0}`,'Voracité : 20 % de la Force prélevés au lancement, temporairement.', 'debuff');
     addTimed('purification','✨','Détox','Détox : protection contre les nouveaux malus.', 'buff');
   }
   const activeTraps=T.normalize(traps,floor).filter(trap=>trap.startsAtFloor===undefined || floor>=trap.startsAtFloor).map(trap=>{
     const type=T.TYPES[trap.type],remaining=T.remaining(trap,floor);
     return {icon:type.icon,label:`${type.description} · ${remaining} ét.`,detail:`Piège de la tour : ${type.description} sur toutes tes waifus (hors bonus permanents). ${remaining} étage${remaining>1?'s':''} encore affecté${remaining>1?'s':''}, étage actuel compris.`,kind:'trap'};
   });
   return {sides,traps:activeTraps, count:sides.player.length+sides.enemy.length+activeTraps.length,turn:nextTurn};
 }
 // Le rapport vient des messages du moteur, jamais d'un nouveau calcul de dégâts.
 function actionLabel(action,classId){
   if(action==='special')return C.SPECIALS[classId]?.name||'Spéciale';
   if(action==='capture')return 'Capture';
   if(action==='switch')return 'Changer de waifu';
   return ({light:'Attaque légère',heavy:'Attaque lourde',defend:'Défense',idle:'Temps écoulé'})[action]||'Aucune action';
 }
 function makeTurnReport(result,info){
   const lines={player:[...(result.reports?.player||[])],enemy:[...(result.reports?.enemy||[])]};
   if(info.switchMessage){
     const idle=lines.player.findIndex(message=>message==='Ta waifu n’agit pas : temps écoulé.');
     if(idle<0)lines.player.unshift(info.switchMessage);
     else lines.player.splice(idle,1,info.switchMessage);
   }
   for(const side of ['player','enemy']){
     const action=side==='player'?info.action:result.aiAction;
     if(result.details?.[side]?.scaling)
       lines[side].push(`Bonus de PV manquants au lancement : ${scaleText(result.details[side].scaling)}.`);
     // Les attaques/soins interrompus par un KO avant l'initiative n'ont pas payé leur coût.
     const cost=side==='player'&&action==='capture'?2:result.details?.[side]?(C.COST[action]||0):0;
     if(cost)lines[side].push(`${side==='player'?'Ta waifu':'L’adversaire'} dépense ${cost} points d’énergie.`);
   }
   return {turn:info.turn,
     player:{name:info.playerName,action:actionLabel(info.action,info.playerClass),lines:lines.player},
     enemy:{name:info.enemyName,action:actionLabel(result.aiAction,info.enemyClass),lines:lines.enemy}};
 }
 function validTurnReport(report,turn){
   const validSide=side=>!!side&&typeof side.name==='string'&&side.name.length<=180&&
     typeof side.action==='string'&&side.action.length<=120&&Array.isArray(side.lines)&&side.lines.length<=20&&
     side.lines.every(line=>typeof line==='string'&&line.length<=1800);
   return !!report&&Number.isSafeInteger(report.turn)&&report.turn===turn&&turn>=0&&validSide(report.player)&&validSide(report.enemy);
 }
 function readTurnReport(battle,playerName,enemyName){
   const turn=Number.isSafeInteger(battle?.turn)?battle.turn:0;
   if(validTurnReport(battle?.turnReport,turn))return battle.turnReport;
   const player={name:playerName,action:'',lines:[]},enemy={name:enemyName,action:'',lines:[]};
   if(turn===0){
     player.lines.push('En attente de ta première action.');
     enemy.lines.push('En attente de la première action adverse.');
   }else{
     // Compatibilité : les versions antérieures sauvegardaient deux blocs séparés par un saut de ligne.
     const messages=typeof battle?.lastMessage==='string'?battle.lastMessage.split('\n'):[];
     if(messages[0])player.lines.push(messages[0]);
     if(messages.length>1)enemy.lines.push(messages.slice(1).join('\n'));
     if(!player.lines.length)player.lines.push('Aucun détail disponible.');
     if(!enemy.lines.length)enemy.lines.push('Aucun détail disponible.');
     if(battle?.lastAction==='capture'&&!battle.lastEnemyAction&&messages[0]?.includes('Capture réussie')){
       player.action='Capture';enemy.action='Aucune action';enemy.lines=['L’adversaire est capturée avant de pouvoir agir.'];
     }
   }
   return {turn,player,enemy};
 }
 function validTurnHistory(history,turn){
   return Array.isArray(history)&&history.length<=2&&history.every((report,index)=>
     validTurnReport(report,report?.turn)&&report.turn>0&&report.turn<(index?history[index-1].turn:turn));
 }
 function recordTurnReport(battle,report){
   const old=battle.turnReport;
   const previous=validTurnHistory(battle.previousTurnReports,report.turn)?battle.previousTurnReports:[];
   if(validTurnReport(old,old?.turn)&&old.turn>0&&old.turn<report.turn){
     battle.previousTurnReports=[old,...previous.filter(entry=>entry.turn<old.turn)].slice(0,2);
   }else if(!validTurnHistory(battle.previousTurnReports,report.turn))battle.previousTurnReports=[];
   battle.turnReport=report;
 }
 function readTurnHistory(battle,playerName,enemyName){
   const current=readTurnReport(battle,playerName,enemyName);
   const previous=validTurnHistory(battle?.previousTurnReports,current.turn)?battle.previousTurnReports:[];
   return [current,...previous];
 }
 window.BellymonCombatUI=Object.freeze({describe,makeTurnReport,validTurnReport,readTurnReport,
   validTurnHistory,recordTurnReport,readTurnHistory});
})();
