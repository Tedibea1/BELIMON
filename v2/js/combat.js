/* BELLYMON — V15.10 : règles des combats et coefficients spéciaux actualisés.
   Module pur pour les tours : aucun minuteur ni accès au navigateur.
   L'interface gère le chrono de 15 s et les malus chronométrés en temps réel.
*/
(() => {
  'use strict';
  const COST=Object.freeze({light:2,heavy:3,special:5,defend:0,idle:0});
  // V15.6 : aucune récupération active d’énergie pendant les combats.
  const RECOVERY_COOLDOWN_TURNS=0;
  const ACTIONS=Object.freeze({
    light:{label:'Légère',power:1.0,accuracy:100},
    heavy:{label:'Lourde',power:1.5,accuracy:null},
    special:{label:'Spéciale',power:0,accuracy:100},
    defend:{label:'Défense',power:0,accuracy:100},
    idle:{label:'Temps écoulé',power:0,accuracy:100}
  });
  const SPECIALS=Object.freeze({
    epeiste:{name:'Coup de fourchette',description:'Force ×2 · coup de fourchette pouvant infliger un critique.'},
    bagarreuse:{name:'Digestion lente',description:'Force ×0,5 · malus inévitable à l’esquive (sauf Détox) : retire 3 énergies par seconde pendant 3 tours (relançable, sans cumul).'},
    archere_arcanique:{name:'Brochette',description:'Force ×1,7 · malus inévitable à l’esquive (sauf Détox) : −15 % Constitution ennemie jusqu’à la fin du combat.'},
    occultiste:{name:'Indigestion',description:'Force ×1 · malus inévitable à l’esquive (sauf Détox) : −2 % aux 3 stats par seconde active jusqu’à −50 %. Dure 3 tours ; relançable sans cooldown ni cumul.'},
    pretresse:{name:'Repas revigorant',description:'Soigne 40 % des PV maximum, sans ressusciter.'},
    griffeuse:{name:'Coup de couteau',description:'Force ×1,5 · test de RAP (100 % si RAP ≥ 2× celle de la cible, 50 % à RAP égale), puis esquive normale ; critique ×2 garanti si elle touche.'},
    vampire:{name:'Pique-assiette',description:'Force ×1,5 · soigne 35 % des dégâts réellement infligés.'},
    spectre:{name:'Vapeur furtive',description:'Force ×1,3 · intangible uniquement au tour d’activation ; indisponible pendant les 2 tours suivants.'},
    nemesis:{name:'Couvercle',description:'Renvoie 40 % des dégâts reçus pendant 5 tours (activation comprise), sans cumul.'},
    maudite:{name:'Oursin',description:'Force ×0,5 · malus impossible à esquiver (sauf Détox) : l’ennemi perd 10 % de ses PV max à chaque attaque offensive durant les 3 tours suivant le lancement, sans cumul.'},
    envouteuse:{name:'Voracité',description:'Force ×1,0 · malus inévitable à l’esquive (sauf Détox) : vole 20 % de la Force ennemie durant les 3 tours suivant le lancement, sans cumul.'},
    exorciste:{name:'Détox',description:'Dissipe les malus et protège des nouveaux malus pendant 5 tours (activation comprise).'},
    mei:{name:'Seconde portion',description:'Force ×1. Marque jusqu’à la fin du combat, même en cas d’esquive ; Force ×1,7 si la cible est déjà marquée. Détox bloque et dissipe la marque.'},
    na_eun:{name:'Restauration',description:'Restaure 1 % des PV max par seconde active pendant les 3 tours suivants. Dissipe immédiatement un malus aléatoire ; relançable sans cumul.'},
    olivia:{name:'Casse-croûte',description:'Force ×1,5. Si le coup touche un bouclier, le détruit et inflige 50 % des dégâts calculés, sans renvoi du Couvercle détruit.'},
    paloma:{name:'Faim de loup',description:'Spéciale Force ×1,3. Toutes les attaques gagnent un bonus de dégâts égal au pourcentage de PV manquants (maximum +100 %).'},
    quintina:{name:'Plat brûlant',description:'Spéciale Force ×1. Toutes les attaques gagnent le double du pourcentage de PV manquants en dégâts (maximum +100 %). La spéciale inflige aussi 10 % de ses dégâts au lanceur, sans descendre sous 50 % des PV max par ce recul.'},
    sabrina:{name:'Plat brûlant',description:'Spéciale Force ×1. Toutes les attaques gagnent le double du pourcentage de PV manquants en dégâts (maximum +100 %). La spéciale inflige aussi 10 % de ses dégâts au lanceur, sans descendre sous 50 % des PV max par ce recul.'},
    yuna:{name:'Addition salée',description:'Force ×1,5 · la cible gagne +2 % FOR, RAP et CONS par seconde active (maximum +50 %) pendant 3 tours. La lanceuse gagne deux fois ce pourcentage de dégâts sur toutes ses attaques contre cette cible (maximum +100 %). Relançable sans cumul ni remise à zéro ; Coupe-faim peut rompre le lien.'},
    xia:{name:'Surcharge',description:'Force ×1,5 · chaque coup réussi ajoute à la cible 20 % de sa Force initiale et renouvelle les 3 tours de Surcharge. Au cinquième coup (+100 %), KO technique immédiat. Coupe-faim, Détox ou Restauration peuvent dissiper la surcharge.'},
    ziyi:{name:'Prise mutuelle',description:'Force ×1,5 · chaque perte de PV réelle est reproduite à 100 % sur l’autre combattante pendant les 3 tours suivants, sans renvoi du renvoi. Soins inchangés. Détox, Coupe-faim ou Restauration dissipent les deux effets ensemble. Relançable sans cumul.'},
    wendy:{name:'Shot de tequila',description:'Force ×1,3 · inverse à 100 % les dégâts et soins des deux combattantes pendant les 3 tours suivants. Les deux effets sont liés : Détox, Coupe-faim ou Restauration peuvent les retirer ensemble. Relançable sans cumul.'},
    valentina:{name:'Festin maudit',description:'Force ×1,5 · Constitution −40 % pour les deux combattantes pendant les 3 tours suivants, même si le coup est esquivé. Détox bloque et dissipe individuellement le malus. Relançable sans cumul.'},
    ursula:{name:'Coupe-faim',description:'Force ×1,5 · retire les bonus actifs de la cible et bloque les nouveaux pendant les 3 tours suivants, y compris les bonus de PV manquants. Malus inévitable à l’esquive (sauf Détox), relançable sans cumul.'},
    tamara:{name:'Météore Burger',description:'Force ×1,7 · intoxication : −5 % des PV max à la fin de chacun des 3 tours suivants, même si le coup est esquivé (sauf Détox). Relançable sans cumul.'},
    rina:{name:'Clone de brume',description:'Invoque un clone avec 70 % des PV max pendant 5 tours (activation comprise). Il absorbe les dégâts adverses, le surplus atteint la lanceuse. Non relançable tant qu’il est actif.'}
  });
  const BONUSES=window.BellymonBonuses;
  const safe=n=>Number.isFinite(n)?Math.max(0,n):0;
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  // Bonus intrinsèque de dégâts de toutes les attaques, basé sur les PV au
  // moment de leur exécution. Le HUD utilise exactement cette même formule.
  function missingHpScaling(hero,effect={},turn=1){
    if(!['paloma','quintina','sabrina'].includes(hero?.classId))return null;
    const m=clamp(1-hero.hp/Math.max(1,hero.maxHp),0,1);
    const bonus=buffsBlocked(effect,turn)?0:['quintina','sabrina'].includes(hero.classId)?Math.min(2*m,1):m;
    const base=['quintina','sabrina'].includes(hero.classId)?1:1.3;
    return {bonus,base,power:base*(1+bonus)};
  }
  function combatStats(character,collectionBonuses={},penalties={},trapPenalties={}){
    const base=character.stats||{};
    // V8 : bonus plat partagé ; aucun coefficient de rang appliqué ici.
    // V9 : seuls les points personnels sont réduits par les pièges.
    // Les bonus permanents (+2 par niveau) ne sont jamais touchés.
    const personal={};
    for(const stat of ['force','rapidite','constitution']){
      personal[stat]=Math.round(safe(base[stat])*(1-clamp(safe(trapPenalties[stat]),0,1)));
    }
    const modified=BONUSES?BONUSES.totalStats(personal,collectionBonuses):{
      force:personal.force+2*safe(collectionBonuses.force),
      rapidite:personal.rapidite+2*safe(collectionBonuses.rapidite),
      constitution:personal.constitution+2*safe(collectionBonuses.constitution)
    };
    const result={};
    for(const stat of ['force','rapidite','constitution']){
      result[stat]=Math.max(0,Math.round(modified[stat]*(1-clamp(safe(penalties[stat]),0,1)+clamp(safe(penalties.statsBoost),0,.5))+(stat==='force'?(penalties.forceFlat||0):0)));
    }
    return result;
  }
  // V15 — Probabilité unique et symétrique pour les DEUX camps.
  // +100 RAP = 100 %, même RAP = 50 %, −100 RAP = 0 %.
  // Les statistiques reçues sont déjà modifiées par les bonus de collection,
  // les pièges et les malus actifs, selon les règles existantes.
  function rapChance(ownStats,opponentStats){
    return clamp(50+(ownStats.rapidite-opponentStats.rapidite)/2,0,100);
  }
  // V15.1 — Règles des critiques/esquives ordinaires inspirées de RPG FURRY V21.
  // Probabilités indépendantes de la RAP adverse, plancher entier, plafonnées à 100 %.
  // Les bonus de collection et malus sont déjà inclus dans la RAP effective reçue.
  function combatChances(stats){
    const chance=Math.floor(safe(stats.rapidite)/2);
    return {dodge:clamp(chance,0,30),critical:clamp(chance,0,40)};
  }
  // V15.2 — Coup de couteau : copie de la formule de réussite d’Assassinat (RPG FURRY V21).
  // Vérification supplémentaire AVANT l’esquive ordinaire de la cible (RAP / 2).
  // Contrairement à la V14.9, on compare le RAPPORT entre les RAP, pas leur écart absolu.
  function griffesAssassinationChance(attackerStats,defenderStats){
    const attackerRap=safe(attackerStats?.rapidite);
    const defenderRap=safe(defenderStats?.rapidite);
    // Furry refuse RAP attaquant = 0 ; BELLYMON autorise 0 après certains malus.
    // Cas limite déterministe : 0 contre 0 => 50 % ; 0 contre >0 => 0 %.
    if(attackerRap===0)return defenderRap===0?50:0;
    return clamp(50+100*((attackerRap-defenderRap)/attackerRap),0,100);
  }
  function emptyEffect(){return {swordCons:false,curse:null,siphon:null,
    intangible:null,spectreReadyTurn:1,recoverReadyTurn:1,mirror:null,bloodCurse:null,
    powerGain:null,powerLoss:null,purification:null,ruptureMark:false,restoration:null,mistClone:null,poison:null,buffBlock:null,cursedFeast:null,inversion:null,mutualGaining:null,surcharge:null,billBoost:null,billGain:null};}
  const active=(e,turn)=>!!e&&turn>=e.startTurn&&turn<=e.expiresTurn;
  const timed=(value)=>value&&Number.isSafeInteger(value.startTurn)&&Number.isSafeInteger(value.expiresTurn)
    && value.startTurn>=1&&value.expiresTurn>=value.startTurn?{startTurn:value.startTurn,expiresTurn:value.expiresTurn}:null;
  // Identifiants d'effets indépendants de leur catégorie. Une nouvelle
  // protection peut rejoindre shield sans assimiler immunité ou intangibilité.
  const EFFECT_CATEGORIES=Object.freeze({mistClone:'shield',mirror:'shield',ruptureMark:'debuff',poison:'debuff',buffBlock:'debuff',cursedFeast:'debuff',inversion:'shared',mutualGaining:'shared',surcharge:'buff',billBoost:'buff',billGain:'buff',restoration:'buff',purification:'buff',intangible:'buff'});
  const shieldFor=(effect,turn)=>Object.keys(EFFECT_CATEGORIES).find(id=>EFFECT_CATEGORIES[id]==='shield'&&active(effect?.[id],turn));
  const maluses=effect=>['swordCons','curse','siphon','bloodCurse','powerLoss','ruptureMark','poison','buffBlock','cursedFeast','inversion','mutualGaining','surcharge'].filter(id=>!!effect?.[id]);
  function offensiveSkill(id){return ['epeiste','bagarreuse','archere_arcanique','occultiste','griffeuse','vampire','spectre','maudite','envouteuse','mei','olivia','paloma','quintina','sabrina','tamara','ursula','valentina','wendy','ziyi','xia','yuna'].includes(id);}
  function isOffensiveAction(character,action){return action==='light'||action==='heavy'||(action==='special'&&offensiveSkill(character.classId));}
  function isPurified(effect,turn){return active(effect?.purification,turn);}
  const buffsBlocked=(effect,turn)=>active(effect?.buffBlock,turn);
  const pairedPower=(loss,gain)=>!!loss&&!!gain&&loss.link===gain.link;
  function normalizeEffects(effects={},turn=1){
    const normalize=src=>{
      const e=emptyEffect();
      if(src && typeof src==='object'){
        e.swordCons=src.swordCons===true;
        const curse=src.curse;
        if(curse && Number.isSafeInteger(curse.expiresTurn) && curse.expiresTurn>0){
          e.curse={expiresTurn:curse.expiresTurn,
            percent:clamp(Number.isFinite(curse.percent)?curse.percent:0,0,50),
            nextTickAt:Number.isFinite(curse.nextTickAt)?Math.max(0,curse.nextTickAt):0};
        }else if(curse && Number.isSafeInteger(curse.startTurn) && curse.startTurn>0){
          // Sauvegardes V12.0.9 : convertir l'ancien −10 %/tour sans
          // invalider un duel commencé avant la mise à jour.
          e.curse={expiresTurn:curse.startTurn+4,
            percent:clamp((turn-curse.startTurn+1)*10,10,50),nextTickAt:0};
        }
        if(src.siphon && Number.isSafeInteger(src.siphon.expiresTurn) && src.siphon.expiresTurn>0){
          e.siphon={expiresTurn:src.siphon.expiresTurn,nextTickAt:Number.isFinite(src.siphon.nextTickAt)?Math.max(0,src.siphon.nextTickAt):0};
        }
        e.intangible=timed(src.intangible);
        e.mirror=timed(src.mirror);
        e.bloodCurse=timed(src.bloodCurse);
        e.poison=timed(src.poison);
        e.buffBlock=timed(src.buffBlock);
        e.cursedFeast=timed(src.cursedFeast);
        e.inversion=timed(src.inversion);
        e.mutualGaining=timed(src.mutualGaining);
        const surcharge=timed(src.surcharge);
        if(surcharge&&Number.isSafeInteger(src.surcharge.base)&&src.surcharge.base>=0&&
          Number.isSafeInteger(src.surcharge.stacks)&&src.surcharge.stacks>=1&&src.surcharge.stacks<=4)
          e.surcharge={...surcharge,base:src.surcharge.base,stacks:src.surcharge.stacks};
        for(const id of ['billBoost','billGain']){
          const effect=timed(src[id]);
          if(effect&&typeof src[id].link==='string'&&src[id].link.length>0&&src[id].link.length<=100){
            e[id]={...effect,link:src[id].link};
            if(id==='billBoost'){
              e[id].percent=clamp(safe(src[id].percent),0,50);
              e[id].nextTickAt=safe(src[id].nextTickAt);
            }
          }
        }
        e.purification=timed(src.purification);
        e.ruptureMark=src.ruptureMark===true;
        const restoration=timed(src.restoration);
        if(restoration)e.restoration={...restoration,nextTickAt:safe(src.restoration.nextTickAt),carry:clamp(Math.floor(safe(src.restoration.carry)),0,99)};
        const clone=timed(src.mistClone);
        if(clone&&Number.isSafeInteger(src.mistClone.hp)&&Number.isSafeInteger(src.mistClone.maxHp)&&src.mistClone.hp>0&&src.mistClone.hp<=src.mistClone.maxHp)
          e.mistClone={...clone,hp:src.mistClone.hp,maxHp:src.mistClone.maxHp};
        e.spectreReadyTurn=Number.isSafeInteger(src.spectreReadyTurn)&&src.spectreReadyTurn>0?src.spectreReadyTurn:1;
        // Absent dans les sauvegardes V14 : la récupération reste immédiatement disponible.
        e.recoverReadyTurn=Number.isSafeInteger(src.recoverReadyTurn)&&src.recoverReadyTurn>0?src.recoverReadyTurn:1;
        for(const id of ['powerGain','powerLoss']){
          const t=timed(src[id]);
          if(t)e[id]={...t,amount:clamp(Number.isFinite(src[id].amount)?src[id].amount:0,0,100000),...(typeof src[id].link==='string'&&src[id].link.length<=100?{link:src[id].link}:{})};
        }
      }
      return e;
    };
    const result={player:normalize(effects?.player),enemy:normalize(effects?.enemy)};
    // Un état partagé n'existe jamais d'un seul côté, même après un rechargement.
    for(const id of ['inversion','mutualGaining']){
      const a=result.player[id],b=result.enemy[id];
      if(!a||!b||a.startTurn!==b.startTurn||a.expiresTurn!==b.expiresTurn)
        result.player[id]=result.enemy[id]=null;
    }
    return result;
  }
  const inverted=(effect,turn)=>active(effect?.inversion,turn);
  function hpChange(hero,delta,flip=false){
    if(hero.hp<=0)return 0;
    const before=hero.hp;
    hero.hp=clamp(before+(flip?-delta:delta),0,hero.maxHp);
    return hero.hp-before;
  }
  // Le renvoi est une perte de PV directe. Ne jamais repasser par
  // strike, inversion, boucliers ou un second renvoi.
  function shareDamage(other,loss,effects,turn){
    if(loss<=0||!active(effects?.player?.mutualGaining,turn)||!active(effects?.enemy?.mutualGaining,turn))return 0;
    return -hpChange(other,-loss);
  }
  function surchargeBonus(effect,turn){
    const value=effect?.surcharge;
    if(!active(value,turn)||buffsBlocked(effect,turn))return 0;
    // Un seul arrondi sur la valeur totale : aucun intérêt composé.
    return Math.round(value.base*value.stacks/5);
  }
  const pairedBill=(gain,boost)=>!!gain&&!!boost&&gain.link===boost.link;
  function billStatBonus(effect,turn){
    return active(effect?.billBoost,turn)&&!buffsBlocked(effect,turn)?clamp(effect.billBoost.percent,0,50)/100:0;
  }
  function billDamageBonus(own,target,turn){
    return active(own?.billGain,turn)&&!buffsBlocked(own,turn)&&pairedBill(own.billGain,target?.billBoost)?2*billStatBonus(target,turn):0;
  }
  function penaltyFor(effect,turn){
    const curse=effect?.curse && turn<=effect.curse.expiresTurn
      ?clamp(effect.curse.percent,0,50)/100:0;
    const boost=!buffsBlocked(effect,turn)&&active(effect?.powerGain,turn)?effect.powerGain.amount:0;
    const drain=active(effect?.powerLoss,turn)?effect.powerLoss.amount:0;
    return {force:curse,rapidite:curse,constitution:curse+(effect?.swordCons?0.15:0)+(active(effect?.cursedFeast,turn)?0.4:0),forceFlat:boost-drain+surchargeBonus(effect,turn),...(billStatBonus(effect,turn)?{statsBoost:billStatBonus(effect,turn)}:{})};
  }
  function canPay(energy,action){return Object.hasOwn(COST,action) && energy>=COST[action];}
  function recoveryTurnsRemaining(turn=1,effect=emptyEffect()){
    return Math.max(0,(effect?.recoverReadyTurn||1)-turn);
  }
  function canRecover(character,turn=1,effect=emptyEffect()){
    return false; // Ancienne API conservée pour les sauvegardes et les extensions.
  }
  function canUseSpecial(character,energy,turn=1,effect=emptyEffect()){
    // Plus de délai propre à Indigestion : chaque nouvelle utilisation
    // réactualise la durée sans empiler les pourcentages.
    return !!character && Object.hasOwn(SPECIALS,character.classId) && canPay(energy,'special') &&
      (character.classId!=='spectre'||turn>=(effect?.spectreReadyTurn||1)) &&
      (character.classId!=='rina'||!active(effect?.mistClone,turn));
  }
  const clockDue=(effect,now)=>!!effect && (!effect.nextTickAt || now>=effect.nextTickAt);
  function timedTickDue(effects,now){
    for(const side of ['player','enemy']){
      const fx=effects?.[side];
      if(fx?.siphon && clockDue(fx.siphon,now))return true;
      if(fx?.curse && fx.curse.percent<50 && clockDue(fx.curse,now))return true;
      if(fx?.billBoost && fx.billBoost.percent<50 && clockDue(fx.billBoost,now))return true;
      if(fx?.restoration && clockDue(fx.restoration,now))return true;
    }
    return false;
  }
  function tickTimedEffects(effects,player,enemy,now=Date.now(),turn=1,intervalMs=1000){
    // En manuel : 1 s ; sous AUTO ×4 : 250 ms. Par défaut, ancien rythme.
    const tickMs=Number.isFinite(intervalMs)&&intervalMs>=50&&intervalMs<=1000?intervalMs:1000;
    const updated=normalizeEffects(effects,turn);
    const changes={siphon:{player:0,enemy:0},curse:{player:0,enemy:0},restoration:{player:0,enemy:0},mutualGaining:{player:0,enemy:0}};
    for(const side of ['player','enemy']){
      const fx=updated[side],target=side==='player'?player:enemy;
      if(!buffsBlocked(fx,turn)&&active(fx.restoration,turn)&&target.hp>0){
        const healing=fx.restoration;
        if(!healing.nextTickAt)healing.nextTickAt=now+tickMs;
        else if(now>=healing.nextTickAt){
          // Accumulation en centièmes de PV : 1 % exact même à bas niveau,
          // tandis que la sauvegarde conserve des PV entiers.
          const hundredths=healing.carry+target.maxHp;
          const flip=inverted(fx,turn);
          const amount=hpChange(target,Math.floor(hundredths/100),flip);
          healing.carry=target.hp>=target.maxHp&&!flip?0:hundredths%100;
          changes.restoration[side]=amount;
          const other=side==='player'?'enemy':'player';
          changes.mutualGaining[other]+=shareDamage(side==='player'?enemy:player,-amount,updated,turn);
          healing.nextTickAt=now+tickMs;
        }
      }
      if(fx.siphon){
        if(!fx.siphon.nextTickAt)fx.siphon.nextTickAt=now+tickMs;
        else if(now>=fx.siphon.nextTickAt){
          const before=target.energy;
          target.energy=Math.max(0,target.energy-3);
          changes.siphon[side]=before-target.energy;
          fx.siphon.nextTickAt=now+tickMs;
        }
      }
      if(active(fx.billBoost,turn)&&!buffsBlocked(fx,turn)&&fx.billBoost.percent<50&&target.hp>0){
        const bill=fx.billBoost;
        if(!bill.nextTickAt)bill.nextTickAt=now+tickMs;
        else if(now>=bill.nextTickAt){
          bill.percent=Math.min(50,bill.percent+2);
          bill.nextTickAt=bill.percent>=50?0:now+tickMs;
        }
      }
      if(fx.curse && fx.curse.percent<50){
        if(!fx.curse.nextTickAt)fx.curse.nextTickAt=now+tickMs;
        else if(now>=fx.curse.nextTickAt){
          fx.curse.percent=Math.min(50,fx.curse.percent+2);
          changes.curse[side]=2;
          fx.curse.nextTickAt=fx.curse.percent>=50?0:now+tickMs;
        }
      }
    }
    return {effects:updated,changes};
  }
  function chooseEnemyAction(energy,rng=Math.random,enemy=null,turn=1,effect=emptyEffect()){
    // Les PNJ ne récupèrent jamais leur énergie. À court de ressources, défense.
    if(energy<COST.light)return 'defend';
    if(inverted(effect,turn)){
      if(canUseSpecial(enemy,energy,turn,effect)&&['exorciste','ursula','na_eun'].includes(enemy?.classId))return 'special';
      return 'defend';
    }
    const choices=[{id:'light',weight:35},{id:'heavy',weight:30},{id:'special',weight:25},{id:'defend',weight:10}]
      .filter(item=>item.id==='special'?canUseSpecial(enemy,energy,turn,effect) && (enemy?.classId!=='na_eun'||enemy.hp<enemy.maxHp||maluses(effect).length):canPay(energy,item.id));
    if(enemy?.classId==='pretresse' && energy>=COST.special && enemy.maxHp>0 && enemy.hp/enemy.maxHp<=0.55 && rng()<0.7)return 'special';
    if(canUseSpecial(enemy,energy,turn,effect)){
      if(enemy?.classId==='vampire'&&enemy.hp<enemy.maxHp*.65&&rng()<.75)return 'special';
      if(enemy?.classId==='spectre'&&!active(effect.intangible,turn)&&rng()<.70)return 'special';
      if(enemy?.classId==='nemesis'&&!active(effect.mirror,turn)&&rng()<.68)return 'special';
      if(enemy?.classId==='exorciste'&&maluses(effect).length&&!isPurified(effect,turn)&&rng()<.85)return 'special';
      if(enemy?.classId==='na_eun'&&(maluses(effect).length||enemy.hp<enemy.maxHp*.7&&!active(effect.restoration,turn))&&rng()<.75)return 'special';
      if(enemy?.classId==='rina'&&rng()<.65)return 'special';
      if(['wendy','ziyi','xia','yuna'].includes(enemy?.classId)&&rng()<.70)return 'special';
      if(['paloma','quintina','sabrina'].includes(enemy?.classId)&&enemy.hp<enemy.maxHp*.65&&rng()<.75)return 'special';
    }
    const total=choices.reduce((sum,item)=>sum+item.weight,0);
    let roll=rng()*total;
    for(const item of choices){roll-=item.weight;if(roll<0)return item.id;}
    return choices.at(-1).id;
  }
  function strike(attacker,defender,action,attackerStats,defenderStats,defends,rng,powerOverride=null,forcedCrit=false,criticalMultiplier=2,incomingMultiplier=1,intangible=false){
    const info=ACTIONS[action];
    if(!info || action==='defend'||action==='idle')throw Error('Attaque invalide');
    const outcome={action,miss:false,dodged:false,critical:false,defended:!!defends,damage:0};
    // Lourde : UN seul jet de précision comparative, sans deuxième esquive.
    // Coup de couteau : 1er jet de réussite basé sur le RAPPORT de RAP, puis
    // 2e jet d'esquive ordinaire (RAP adverse / 2), comme Assassinat dans Furry.
    // Autres légères/spéciales : précision propre puis esquive ordinaire.
    // L'intangibilité du Spectre reste une immunité indépendante.
    const comparativeAccuracy=action==='heavy'?rapChance(attackerStats,defenderStats):null;
    const isGriffes=action==='special'&&attacker.classId==='griffeuse';
    if(isGriffes){
      if(rng()*100>=griffesAssassinationChance(attackerStats,defenderStats)){
        outcome.miss=true;return outcome;
      }
    }else if(comparativeAccuracy!==null){
      if(rng()*100>=comparativeAccuracy){outcome.miss=true;return outcome;}
    }else if(rng()*100>=info.accuracy){outcome.miss=true;return outcome;}
    if(intangible){outcome.dodged=true;return outcome;}
    if(comparativeAccuracy===null && rng()*100<combatChances(defenderStats).dodge){
      outcome.dodged=true;return outcome;
    }
    const power=powerOverride===null?info.power:powerOverride;
    let damage=Math.round((attackerStats.force*power)*100/(100+defenderStats.constitution));
    outcome.critical=forcedCrit || rng()*100<combatChances(attackerStats).critical;
    // Tous les coups critiques, y compris le Coup de couteau, utilisent ×2.
    if(outcome.critical)damage*=criticalMultiplier;
    if(defends)damage=Math.round(damage*0.5);
    // Multiplicateur de dégâts générique, sans bonus de récupération.
    if(incomingMultiplier!==1)damage=Math.round(damage*incomingMultiplier);
    outcome.damage=Math.max(1,damage);
    defender.hp=Math.max(0,defender.hp-outcome.damage);
    return outcome;
  }
  function formatOutcome(name,target,action,res,classId=''){
    if(action==='idle')return `${name} n’agit pas : temps écoulé.`;
    if(action==='defend')return `${name} se protège (−50 % des dégâts).`;
    const skill=action==='special'?SPECIALS[classId]?.name:'';
    const verb=skill?` utilise ${skill}`:action==='heavy'?' lance une attaque lourde':' lance une attaque légère';
    if(res?.miss)return `${name}${verb}, mais rate son coup.`;
    if(res?.dodged)return `${target} esquive ${skill||'l’attaque'} !`;
    if(res?.targetHeal!==undefined)return `Shot de tequila : ${name} soigne ${target} de ${res.targetHeal} PV au lieu de lui infliger des dégâts.`;
    if(res?.selfDamage!==undefined)return `Shot de tequila : ${name} perd ${res.selfDamage} PV au lieu de se soigner.`;
    if(res?.heal!==undefined)return `${name} utilise ${skill} et récupère ${res.heal} PV.`;
    if(res?.support!==undefined)return `${name} utilise ${skill} : ${res.support}.`;
    return `${name}${verb} : ${res.damage} dégâts${res.critical?' — CRITIQUE !':''}${res.defended?' (défense)':''}.`;
  }
  function tickPoison(hero,effect,turn){
    if(hero.hp<=0||!active(effect?.poison,turn))return 0;
    return -hpChange(hero,-Math.max(1,Math.round(hero.maxHp*.05)),inverted(effect,turn));
  }
  function expireEffects(effects,turn){
    for(const side of ['player','enemy']){
      const effect=effects[side];
      if(effect.curse && turn>=effect.curse.expiresTurn)effect.curse=null;
      if(effect.siphon && turn>=effect.siphon.expiresTurn)effect.siphon=null;
      for(const kind of ['intangible','mirror','bloodCurse','powerGain','powerLoss','purification','restoration','mistClone','poison','buffBlock','cursedFeast','inversion','mutualGaining','surcharge','billBoost','billGain']){
        if(effect[kind]&&turn>=effect[kind].expiresTurn)effect[kind]=null;
      }
    }
  }
  // Deux actions sélectionnées sur le même chrono ; priorité Défense, puis Rapidité.
  // La défense protège même si l'autre combattante est plus rapide.
  function combatOrder(playerAction,enemyAction,pStats,eStats,rng=Math.random){
    if(playerAction==='defend' && enemyAction!=='defend')return ['player','enemy'];
    if(enemyAction==='defend' && playerAction!=='defend')return ['enemy','player'];
    if(pStats.rapidite>eStats.rapidite)return ['player','enemy'];
    if(eStats.rapidite>pStats.rapidite)return ['enemy','player'];
    return rng()<0.5?['player','enemy']:['enemy','player'];
  }
  function resolveTurn(player,enemy,playerAction,bonuses={},rng=Math.random,context={}){
    const turn=Number.isSafeInteger(context.turn)&&context.turn>0?context.turn:1;
    const effects=normalizeEffects(context.effects,turn);
    const trapPenalties=context.trapPenalties||{};
    if(playerAction==='special'?!canUseSpecial(player,player.energy,turn,effects.player):
      !canPay(player.energy,playerAction))
      throw Error('Énergie insuffisante ou action non disponible');
    if(player.hp<=0||enemy.hp<=0)throw Error('Combat terminé');
    const requested=context.enemyAction;
    const ai=(requested && (requested==='defend' || (requested==='special'
      ?canUseSpecial(enemy,enemy.energy,turn,effects.enemy):canPay(enemy.energy,requested))))
      ?requested:chooseEnemyAction(enemy.energy,rng,enemy,turn,effects.enemy);
    const p={...player},e={...enemy};
    const playerDefends=playerAction==='defend',enemyDefends=ai==='defend';
    const details={player:null,enemy:null},reports={player:[],enemy:[]};
    const pStats=combatStats(p,bonuses,penaltyFor(effects.player,turn),trapPenalties);
    const eStats=combatStats(e,{},penaltyFor(effects.enemy,turn),{});
    const order=combatOrder(playerAction,ai,pStats,eStats,rng);
    // Les deux actions sont choisies simultanément : les protections qui prennent
    // effet « ce tour » sont prêtes même si leur lanceuse est plus lente.
    function clearInversion(report){
      if(effects.player.inversion||effects.enemy.inversion){
        effects.player.inversion=effects.enemy.inversion=null;
        report.push('Shot de tequila : inversion dissipée pour les deux combattantes.');
      }
    }
    function clearMutual(report){
      if(effects.player.mutualGaining||effects.enemy.mutualGaining){
        effects.player.mutualGaining=effects.enemy.mutualGaining=null;
        report.push('Prise mutuelle : lien dissipé pour les deux combattantes.');
      }
    }
    function shareLoss(other,loss,report,label){
      const amount=shareDamage(other,loss,effects,turn);
      if(amount>0)report.push(`Prise mutuelle : ${label} perd ${amount} PV par le lien.`);
    }
    function clearMaluses(effect){
      const had=maluses(effect).length>0;
      effect.swordCons=false;effect.curse=null;effect.siphon=null;effect.bloodCurse=null;
      effect.powerLoss=null;effect.ruptureMark=false;effect.poison=null;effect.buffBlock=null;effect.cursedFeast=null;effect.surcharge=null;
      return had;
    }
    function precast(attacker,defender,action,own,target,owner){
      if(action!=='special')return;
      if(attacker.classId==='spectre'){
        own.spectreReadyTurn=turn+3;
        if(buffsBlocked(own,turn))reports[owner].push('Coupe-faim bloque le bonus.');
        else {own.intangible={startTurn:turn,expiresTurn:turn};reports[owner].push('Vapeur furtive : esquive garantie pendant ce tour uniquement.');}
      }else if(attacker.classId==='nemesis'){
        if(!buffsBlocked(own,turn))own.mirror={startTurn:turn,expiresTurn:turn+4};
      }else if(attacker.classId==='rina'){
        const hp=Math.max(1,Math.round(attacker.maxHp*.7));
        if(!buffsBlocked(own,turn))own.mistClone={startTurn:turn,expiresTurn:turn+4,hp,maxHp:hp};
      }else if(attacker.classId==='exorciste'){
        if(pairedPower(own.powerLoss,target.powerGain))target.powerGain=null; // le lien du vol de Force est rompu
        if(own.inversion)clearInversion(reports[owner]);
        if(own.mutualGaining)clearMutual(reports[owner]);
        clearMaluses(own);
        own.purification={startTurn:turn,expiresTurn:turn+4};
      }
    }
    // Les protections de Némésis et de l'Exorciste sont prêtes dès le tour
    // d'incantation, indépendamment de la RAP et de l'ordre d'initiative.
    // En V15.4, la Maudite applique son malus APRES avoir touché, et
    // uniquement pour les trois tours SUIVANTS.
    for(const side of ['player','enemy']){
      const actor=side==='player'?p:e;
      const action=side==='player'?playerAction:ai;
      precast(actor,side==='player'?e:p,action,effects[side],effects[side==='player'?'enemy':'player'],side);
    }
    function act(attacker,defender,action,owner,target,attackerEffect,targetEffect,defends,name,targetName){
      const report=reports[owner];
      if(action==='defend'||action==='idle'){
        report.push(formatOutcome(name,targetName,action,null));return null;
      }
      const aStats=combatStats(attacker,owner==='player'?bonuses:{},penaltyFor(attackerEffect,turn),owner==='player'?trapPenalties:{});
      const dStats=combatStats(defender,target==='player'?bonuses:{},penaltyFor(targetEffect,turn),target==='player'?trapPenalties:{});
      if(action==='special' && attacker.classId==='pretresse'){
        const flip=inverted(attackerEffect,turn);
        const delta=hpChange(attacker,Math.round(attacker.maxHp*.4),flip);
        const result=flip?{selfDamage:-delta}:{heal:delta};report.push(formatOutcome(name,targetName,action,result,attacker.classId));shareLoss(defender,-delta,report,targetName);return result;
      }
      if(action==='special' && attacker.classId==='na_eun'){
        const ids=maluses(attackerEffect);
        if(ids.length){
          const removed=ids[Math.min(ids.length-1,Math.floor(rng()*ids.length))];
          if(removed==='powerLoss'&&pairedPower(attackerEffect.powerLoss,targetEffect.powerGain))targetEffect.powerGain=null;
          if(removed==='inversion')clearInversion(report);
          else if(removed==='mutualGaining')clearMutual(report);
          else attackerEffect[removed]=['swordCons','ruptureMark'].includes(removed)?false:null;
          report.push('Restauration : un malus dissipé.');
        }
        // Le tour d'incantation est déjà résolu : trois chronos suivants complets.
        if(buffsBlocked(attackerEffect,turn)){const result={support:'bonus bloqué par Coupe-faim'};report.push(formatOutcome(name,targetName,action,result,attacker.classId));return result;}
        const existing=attackerEffect.restoration;
        attackerEffect.restoration={startTurn:turn+1,expiresTurn:turn+3,nextTickAt:existing?.nextTickAt||0,carry:existing?.carry||0};
        const result={support:'1 % des PV max par seconde active pendant 3 tours'};
        report.push(formatOutcome(name,targetName,action,result,attacker.classId));return result;
      }
      if(action==='special' && attacker.classId==='rina'){
        const result={support:buffsBlocked(attackerEffect,turn)?'bonus bloqué par Coupe-faim':'clone de brume invoqué pendant 5 tours'};
        report.push(formatOutcome(name,targetName,action,result,attacker.classId));return result;
      }
      if(action==='special' && ['nemesis','exorciste'].includes(attacker.classId)){
        const message=attacker.classId==='nemesis'
          ? (buffsBlocked(attackerEffect,turn)?'bonus bloqué par Coupe-faim':'renvoi de 40 % des dégâts reçus pendant 5 tours (activation comprise)')
          :'malus dissipés et protection pendant 5 tours (activation comprise)';
        const result={support:message};report.push(formatOutcome(name,targetName,action,result,attacker.classId));return result;
      }
      let power=null,forcedCrit=false,scaling=missingHpScaling(attacker,attackerEffect,turn);
      // Le bonus s'applique à l'attaque choisie une seule fois.
      if(scaling&&action!=='special'){
        const base=ACTIONS[action].power;
        scaling={bonus:scaling.bonus,base,power:base*(1+scaling.bonus)};
        power=scaling.power;
      }
      if(action==='special'){
        power={epeiste:2.0,bagarreuse:0.5,archere_arcanique:1.7,occultiste:1.0,griffeuse:1.5,vampire:1.5,spectre:1.3,maudite:0.5,envouteuse:1.0}[attacker.classId];
        switch(attacker.classId){
          case 'quintina':case 'sabrina':case 'paloma':power=scaling.power;break;
          case 'tamara':power=1.7;break;
          case 'wendy':power=1.3;break;
          case 'ursula':case 'valentina':case 'ziyi':case 'xia':case 'yuna':power=1.5;break;
          case 'mei':power=targetEffect.ruptureMark?1.7:1;break;
          case 'olivia':power=1.5;break;
        }
        forcedCrit=attacker.classId==='griffeuse';
      }
      const billBonus=billDamageBonus(attackerEffect,targetEffect,turn);
      if(billBonus>0)power=(power??ACTIONS[action].power)*(1+billBonus);
      const beforeHp=defender.hp;
      const shatter=action==='special'&&attacker.classId==='olivia'?shieldFor(targetEffect,turn):null;
      const result=strike(attacker,defender,action,aStats,dStats,defends,rng,power,forcedCrit,2,
        shatter?0.5:1,active(targetEffect.intangible,turn));
      if(scaling)result.scaling=scaling;
      if(billBonus>0)result.billBonus=billBonus;
      if(shatter&&!result.miss&&!result.dodged){
        targetEffect[shatter]=null;
        report.push('Casse-croûte : bouclier détruit.');
      }
      const flipped=inverted(targetEffect,turn);
      const nominalDamage=result.damage;
      if(flipped&&result.damage>0){
        defender.hp=beforeHp;
        result.targetHeal=hpChange(defender,result.damage);
        result.damage=0;
      }
      // Le clone protège la combattante des coups adverses ; le surplus
      // reste un dégât de cette attaque, pas un nouveau coup.
      if(result.damage>0&&active(targetEffect.mistClone,turn)){
        const absorbed=Math.min(result.damage,targetEffect.mistClone.hp);
        targetEffect.mistClone.hp-=absorbed;
        if(targetEffect.mistClone.hp===0)targetEffect.mistClone=null;
        result.damage-=absorbed;
        defender.hp=Math.max(0,beforeHp-result.damage);
        report.push(`Clone de brume : ${absorbed} dégâts absorbés.`);
      }
      report.push(formatOutcome(name,targetName,action,result,attacker.classId));
      if(billBonus>0)report.push(`Addition salée : bonus de dégâts +${Math.round(billBonus*100)} %.`);
      shareLoss(attacker,beforeHp-defender.hp,report,name);
      if(action==='special'&&['quintina','sabrina'].includes(attacker.classId)&&(flipped?nominalDamage:result.damage)>0){
        const actual=Math.min(beforeHp,flipped?nominalDamage:result.damage);
        const recoil=Math.min(Math.round(actual*.10),Math.max(0,attacker.hp-Math.ceil(attacker.maxHp*.5)));
        const delta=hpChange(attacker,-recoil,inverted(attackerEffect,turn));
        if(delta>0)report.push(`Shot de tequila : ${name} récupère ${delta} PV grâce au recul de Plat brûlant.`);
        else if(delta<0)report.push(`Plat brûlant : ${name} perd ${-delta} PV.`);
        shareLoss(defender,-delta,report,targetName);
      }
      if(action==='special'&&attacker.classId==='vampire'&&(flipped?nominalDamage:result.damage)>0){
        const delta=hpChange(attacker,Math.round((flipped?nominalDamage:result.damage)*.35),inverted(attackerEffect,turn));
        if(delta>0)report.push(`${name} récupère ${delta} PV grâce à Pique-assiette.`);
        else if(delta<0)report.push(`Shot de tequila : ${name} perd ${-delta} PV à cause de Pique-assiette.`);
        shareLoss(defender,-delta,report,targetName);
      }
      if(result.damage>0&&!shatter&&active(targetEffect.mirror,turn)){
        const reflected=Math.max(1,Math.round(result.damage*.40));
        let remaining=reflected;
        if(active(attackerEffect.mistClone,turn)){
          const absorbed=Math.min(remaining,attackerEffect.mistClone.hp);
          attackerEffect.mistClone.hp-=absorbed;remaining-=absorbed;
          if(attackerEffect.mistClone.hp===0)attackerEffect.mistClone=null;
          report.push(`Clone de brume : ${absorbed} dégâts absorbés.`);
        }
        const reflectedLoss=-hpChange(attacker,-remaining);
        shareLoss(defender,reflectedLoss,report,targetName);
        report.push(`🪞 Couvercle : ${reflected} dégâts renvoyés à ${name}.`);
      }
      if(isOffensiveAction(attacker,action)&&active(attackerEffect.bloodCurse,turn)){
        const penalty=Math.max(1,Math.round(attacker.maxHp*.10));
        const delta=hpChange(attacker,-penalty,inverted(attackerEffect,turn));
        if(inverted(attackerEffect,turn))report.push(`Shot de tequila : ${name} récupère ${delta} PV grâce à Oursin.`);
        else report.push(`🩸 Oursin : ${name} perd ${penalty} PV en attaquant.`);
        shareLoss(defender,-delta,report,targetName);
      }
      // Les cinq malus de sort sont indépendants de la frappe physique.
      // MISS, esquive et intangibilité évitent les dégâts, jamais le statut ;
      // seule Détox peut bloquer les malus. Les autres spéciales
      // (attaques, soin, protections) conservent leur comportement.
      if(action==='special'){
        switch(attacker.classId){
          case 'mei':{
            if(isPurified(targetEffect,turn))report.push('Marque de Seconde portion bloquée par Détox.');
            else{targetEffect.ruptureMark=true;report.push('Seconde portion : cible marquée jusqu’à la fin du combat.');}
            break;
          }
          case 'maudite':{
            if(isPurified(targetEffect,turn)){report.push('Oursin bloqué par Détox.');break;}
            // Tour de lancement exclu : seuls T+1, T+2, T+3 sont concernés.
            targetEffect.bloodCurse={startTurn:turn+1,expiresTurn:turn+3};
            report.push('Oursin appliqué : −10 % PV max par attaque offensive durant les 3 prochains tours.');
            break;
          }
          case 'envouteuse':{
            if(isPurified(targetEffect,turn)){report.push('Voracité bloquée par Détox.');break;}
            if(buffsBlocked(attackerEffect,turn)){report.push('Coupe-faim bloque le bonus.');break;}
            // Transfert de 20 % de la Force effective, sans empilement ; la Force
            // disponible est calculée sans le transfert temporaire précédent.
            const unaffected=combatStats(defender,target==='player'?bonuses:{},
              {...penaltyFor(targetEffect,turn),forceFlat:0},target==='player'?trapPenalties:{});
            const amount=Math.max(0,Math.round(unaffected.force*0.20));
            const link=turn+':'+owner;
            attackerEffect.powerGain={startTurn:turn+1,expiresTurn:turn+3,amount,link};
            targetEffect.powerLoss={startTurn:turn+1,expiresTurn:turn+3,amount,link};
            report.push(`${amount} FOR transférée(s) (20 % de la Force adverse) : actif pendant les 3 prochains tours, sans cumul.`);
            break;
          }
          case 'valentina':{
            // Independent, owner-bound debuffs. No link or stacking: a relay
            // keeps the malus on the two original owners.
            for(const [fx,label] of [[attackerEffect,name],[targetEffect,targetName]]){
              if(isPurified(fx,turn)){
                report.push(`Festin maudit : Détox protège ${label}.`);
              }else{
                fx.cursedFeast={startTurn:active(fx.cursedFeast,turn)?fx.cursedFeast.startTurn:turn+1,expiresTurn:turn+3};
                report.push(`Festin maudit : ${label} perd 40 % de Constitution pendant les 3 prochains tours.`);
              }
            }
            break;
          }
          case 'yuna':{
            // Les deux états appartiennent aux combattantes d'origine.
            if(buffsBlocked(attackerEffect,turn)||buffsBlocked(targetEffect,turn)){
              report.push('Addition salée : bonus bloqués par Coupe-faim.');break;
            }
            const existing=active(targetEffect.billBoost,turn)&&pairedBill(attackerEffect.billGain,targetEffect.billBoost)?targetEffect.billBoost:null;
            const link=existing?.link??turn+':'+owner;
            const startTurn=existing?.startTurn??turn;
            targetEffect.billBoost={startTurn,expiresTurn:turn+3,link,percent:existing?.percent??0,nextTickAt:existing?.nextTickAt??0};
            attackerEffect.billGain={startTurn,expiresTurn:turn+3,link};
            report.push('Addition salée : statistiques adverses +2 %/s (max. +50 %), bonus de dégâts du lanceur doublé (max. +100 %), 3 tours.');
            break;
          }
          case 'ziyi':{
            if(isPurified(attackerEffect,turn)||isPurified(targetEffect,turn)||buffsBlocked(attackerEffect,turn)||buffsBlocked(targetEffect,turn)){
              report.push('Prise mutuelle : lien bloqué par Détox ou Coupe-faim.');break;
            }
            const existing=attackerEffect.mutualGaining;
            const start=active(existing,turn)?existing.startTurn:turn+1;
            attackerEffect.mutualGaining={startTurn:start,expiresTurn:turn+3};
            targetEffect.mutualGaining={...attackerEffect.mutualGaining};
            report.push('Prise mutuelle : chaque perte de PV est reproduite à 100 % sur l’autre combattante pendant les 3 prochains tours.');
            break;
          }
          case 'wendy':{
            if(isPurified(attackerEffect,turn)||isPurified(targetEffect,turn)||buffsBlocked(attackerEffect,turn)||buffsBlocked(targetEffect,turn)){
              report.push('Shot de tequila : inversion bloquée par Détox ou Coupe-faim.');break;
            }
            const start=inverted(attackerEffect,turn)?attackerEffect.inversion.startTurn:turn+1;
            attackerEffect.inversion={startTurn:start,expiresTurn:turn+3};
            targetEffect.inversion={...attackerEffect.inversion};
            report.push('Shot de tequila : dégâts et soins inversés à 100 % pour les deux combattantes pendant les 3 prochains tours.');
            break;
          }
          case 'ursula':{
            if(isPurified(targetEffect,turn)){report.push('Coupe-faim bloqué par Détox.');break;}
            if(targetEffect.inversion)clearInversion(report);
            if(targetEffect.mutualGaining)clearMutual(report);
            // Retirer les bonus immédiatement après la frappe ; les malus et
            // les bonus permanents de collection ne sont pas modifiés.
            if(pairedPower(attackerEffect.powerLoss,targetEffect.powerGain))attackerEffect.powerLoss=null;
            if(pairedBill(attackerEffect.billGain,targetEffect.billBoost))attackerEffect.billGain=null;
            if(pairedBill(targetEffect.billGain,attackerEffect.billBoost))attackerEffect.billBoost=null;
            for(const id of ['intangible','mirror','mistClone','restoration','powerGain','purification','surcharge','billBoost','billGain'])targetEffect[id]=null;
            const existing=targetEffect.buffBlock;
            targetEffect.buffBlock={startTurn:buffsBlocked(targetEffect,turn)?existing.startTurn:turn,expiresTurn:turn+3};
            report.push('Coupe-faim : bonus retirés et bloqués pendant les 3 prochains tours.');
            break;
          }
          case 'tamara':{
            if(isPurified(targetEffect,turn)){report.push('Intoxication de Météore Burger bloquée par Détox.');break;}
            const existing=targetEffect.poison;
            targetEffect.poison={startTurn:active(existing,turn)?existing.startTurn:turn+1,expiresTurn:turn+3};
            report.push('Météore Burger : intoxication −5 % des PV max pendant les 3 prochains tours, sans cumul.');
            break;
          }
          case 'archere_arcanique':if(!isPurified(targetEffect,turn)){targetEffect.swordCons=true;report.push('Constitution adverse −15 % jusqu’à la fin du combat.');}else report.push('Malus bloqué par Détox.');break;
          case 'bagarreuse':if(!isPurified(targetEffect,turn)){targetEffect.siphon={expiresTurn:turn+2,nextTickAt:0};report.push('Digestion lente active pendant 3 tours : −3 EN/s.');}else report.push('Digestion lente bloquée par Détox.');break;
          case 'occultiste':{
            if(isPurified(targetEffect,turn)){report.push('Indigestion bloquée par Détox.');break;}
            const existing=targetEffect.curse;
            targetEffect.curse=existing && existing.expiresTurn>=turn
              ?{...existing,expiresTurn:turn+2}
              :{expiresTurn:turn+2,percent:0,nextTickAt:0};
            report.push(existing?'Indigestion renouvelée (3 tours, sans cumul).':'Indigestion active : −2 %/s aux 3 stats, jusqu’à −50 %.');
            break;
          }
          default:break;
        }
      }
      // Surcharge est attachée à la cible, et chaque frappe réussie
      // (y compris les attaques d'un relais) avance exactement d'un cran.
      // Les effets du sort sont déjà appliqués : Coupe-faim peut retirer
      // la surcharge avant que sa propre frappe ne puisse l'augmenter.
      const current=active(targetEffect.surcharge,turn)?targetEffect.surcharge:null;
      const starts=action==='special'&&attacker.classId==='xia';
      if(defender.hp>0&&!result.miss&&!result.dodged&&(starts||current)){
        if(isPurified(targetEffect,turn)||buffsBlocked(targetEffect,turn)){
          if(starts)report.push('Surcharge bloquée par Détox ou Coupe-faim.');
        }else{
          const base=current?.base??dStats.force;
          const stacks=(current?.stacks||0)+1;
          if(stacks>=5){
            // Le KO technique est un état final, pas un dégât à renvoyer.
            targetEffect.surcharge=null;
            defender.hp=0;
            report.push(`Surcharge : ${targetName} atteint +100 % de Force et subit un KO technique !`);
          }else{
            targetEffect.surcharge={startTurn:current?.startTurn??turn,expiresTurn:turn+3,base,stacks};
            report.push(`Surcharge : ${targetName} gagne +${stacks*20} % de Force initiale (${surchargeBonus(targetEffect,turn)} FOR), 3 tours renouvelés.`);
          }
        }
      }
      return result;
    }
    for(const side of order){
      if(p.hp<=0||e.hp<=0){
        reports[side].push(side==='player'?'Ta waifu est KO avant de pouvoir agir.':'L’adversaire est KO avant de pouvoir agir.');
        continue;
      }
      const action=side==='player'?playerAction:ai;
      const attacker=side==='player'?p:e;
      const defender=side==='player'?e:p;
      attacker.energy-=COST[action];
      details[side]=act(attacker,defender,action,side,side==='player'?'enemy':'player',
        effects[side],effects[side==='player'?'enemy':'player'],side==='player'?enemyDefends:playerDefends,
        side==='player'?'Ta waifu':'L’adversaire',side==='player'?'L’adversaire':'Ta waifu');
    }
    // Poison : un seul tic à la fin du tour, uniquement si le duel continue.
    // Les deux propriétaires sont traités simultanément, avant expiration.
    if(p.hp>0&&e.hp>0){
      for(const side of ['player','enemy']){
        const hero=side==='player'?p:e, damage=tickPoison(hero,effects[side],turn);
        if(damage<0)reports[side].push(`Shot de tequila : ${side==='player'?'Ta waifu':'L’adversaire'} récupère ${-damage} PV grâce à Intoxication.`);
        else if(damage>0)reports[side].push(`☠️ Intoxication : ${side==='player'?'Ta waifu':'L’adversaire'} perd ${damage} PV.`);
        shareLoss(side==='player'?e:p,damage,reports[side],side==='player'?'L’adversaire':'Ta waifu');
      }
    }
    // Retour de la règle historique : un duel sans énergie des deux côtés
    // doit pouvoir se terminer, y compris en mode AUTO et dans la tour.
    if(p.energy<COST.light && e.energy<COST.light && p.hp>0 && e.hp>0){
      const fatigue=15;
      p.hp=Math.max(0,p.hp-fatigue);
      e.hp=Math.max(0,e.hp-fatigue);
      details.exhaustion={player:fatigue,enemy:fatigue};
      reports.player.push(`Épuisement : les deux combattantes perdent ${fatigue} PV.`);
    }
    if(p.hp===0)reports.player.push('Ta waifu est KO !');
    if(e.hp===0)reports.enemy.push('L’adversaire est KO !');
    const result=p.hp===0?'lost':e.hp===0?'won':'fighting';
    expireEffects(effects,turn);
    // Conserver la présentation « joueur / ennemi », même si l'ennemi a agi avant.
    const summary=[reports.player.join(' '),reports.enemy.join(' ')].filter(Boolean).join('\n');
    return {player:p,enemy:e,effects,aiAction:ai,playerAction,details,reports,summary,result,order};
  }

  window.TDWCombat=Object.freeze({COST,ACTIONS,SPECIALS,buffsBlocked,inverted,surchargeBonus,billDamageBonus,billStatBonus,missingHpScaling,EFFECT_CATEGORIES,RECOVERY_COOLDOWN_TURNS,recoveryTurnsRemaining,canRecover,combatStats,combatChances,rapChance,griffesAssassinationChance,emptyEffect,normalizeEffects,tickPoison,
    penaltyFor,canPay,canUseSpecial,combatOrder,expireEffects,timedTickDue,tickTimedEffects,chooseEnemyAction,strike,resolveTurn});
})();
