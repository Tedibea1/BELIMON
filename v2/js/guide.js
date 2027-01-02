/* BELIMON 2.0 — Guide des six profils et des compétences individuelles. */
(() => {
  'use strict';
  const CHARACTER_GUIDE = Object.freeze({
    epeiste:{flavour:'Combattante offensive à l’épée, solide au corps à corps.',skill:'Coup de fourchette',kind:'Attaque puissante',description:'Assène un puissant coup de fourchette pouvant infliger un critique.'},
    bagarreuse:{flavour:'Protectrice robuste, faite pour encaisser et épuiser ses ennemis.',skill:'Digestion lente',kind:'Attaque et épuisement',description:'Porte un coup qui draine progressivement l’énergie adverse pendant 3 tours, même si l’attaque est esquivée. Détox bloque le malus.'},
    archere_arcanique:{flavour:'Spécialiste des dégâts magiques, très offensive mais fragile.',skill:'Brochette',kind:'Attaque et affaiblissement',description:'Projette une brochette magique. Même si l’attaque est esquivée, le malus de Constitution s’applique, sauf sous Détox.'},
    occultiste:{flavour:'Experte des malédictions qui fragilisent progressivement la cible.',skill:'Indigestion',kind:'Attaque et malédiction',description:'Frappe sa cible et l’affaiblit progressivement en Force, Rapidité et Constitution pendant 3 tours. Le malus passe même après une esquive, sauf Détox.'},
    pretresse:{flavour:'Soigneuse équilibrée, précieuse pour prolonger les combats.',skill:'Repas revigorant',kind:'Soin',description:'Restaure une part importante de ses propres points de vie. Ne permet pas de ressusciter.'},
    griffeuse:{flavour:'Assassin rapide et redoutable lorsqu’elle réussit sa frappe.',skill:'Coup de couteau',kind:'Attaque critique',description:'Tente une attaque dont la réussite dépend de sa Rapidité face à celle de sa cible. Si elle touche, son coup est critique.'},
    vampire:{flavour:'Prédatrice capable de se régénérer en blessant ses adversaires.',skill:'Pique-assiette',kind:'Attaque et vol de vie',description:'Attaque son ennemi et récupère de la vie en fonction des dégâts qu’elle lui inflige.'},
    spectre:{flavour:'Combattante insaisissable qui privilégie la Rapidité et les ouvertures.',skill:'Vapeur furtive',kind:'Attaque et protection',description:'Frappe sa cible et esquive toutes les attaques du tour d’activation uniquement. Le sort est indisponible pendant les 2 tours suivants.'},
    nemesis:{flavour:'Défenseuse qui transforme les attaques reçues en représailles.',skill:'Couvercle',kind:'Protection et riposte',description:'Active un couvercle protecteur qui renvoie une partie des dégâts subis pendant 5 tours.'},
    maudite:{flavour:'Combattante résistante qui punit les ennemis trop agressifs.',skill:'Oursin',kind:'Attaque et malédiction',description:'Projette un oursin : même si le coup est esquivé, le malus s’applique. L’ennemi perd de la vie chaque fois qu’il attaque pendant les tours suivants. Détox peut le bloquer.'},
    envouteuse:{flavour:'Sorcière polyvalente qui retourne la puissance ennemie à son avantage.',skill:'Voracité',kind:'Attaque et affaiblissement',description:'Lance une attaque magique et dérobe temporairement une part de la Force adverse, même si le coup est esquivé. Détox bloque le vol.'},
    exorciste:{flavour:'Spécialiste de la purification et de la défense contre les malus.',skill:'Détox',kind:'Protection',description:'Dissipe ses effets négatifs et se protège contre les nouveaux malus pendant 5 tours.'},
    mei:{skill:'Seconde portion',kind:'Attaque et affaiblissement',description:'Force ×1. Marque jusqu’à la fin du combat, même en cas d’esquive ; Force ×1,7 si la cible est déjà marquée. Détox bloque et dissipe la marque.'},
    na_eun:{skill:'Restauration',kind:'Soin et dissipation',description:'Restaure 1 % des PV max par seconde active pendant les 3 tours suivants. Dissipe immédiatement un malus aléatoire ; relançable sans cumul.'},
    olivia:{skill:'Casse-croûte',kind:'Attaque anti-bouclier',description:'Force ×1,5. Si le coup touche un bouclier, le détruit et inflige 50 % des dégâts calculés, sans renvoi du Couvercle détruit.'},
    paloma:{skill:'Faim de loup',kind:'Attaque croissante',description:'Spéciale Force ×1,3. Toutes les attaques gagnent un bonus de dégâts égal au pourcentage de PV manquants (maximum +100 %).'},
    quintina:{skill:'Plat brûlant',kind:'Attaque et sacrifice',description:'Spéciale Force ×1. Toutes les attaques gagnent le double du pourcentage de PV manquants en dégâts (maximum +100 %). La spéciale inflige aussi 10 % de ses dégâts au lanceur, sans descendre sous 50 % des PV max par ce recul.'},
    sabrina:{skill:'Plat brûlant',kind:'Attaque et sacrifice',description:'Spéciale Force ×1. Toutes les attaques gagnent le double du pourcentage de PV manquants en dégâts (maximum +100 %). La spéciale inflige aussi 10 % de ses dégâts au lanceur, sans descendre sous 50 % des PV max par ce recul.'},
    yuna:{skill:'Addition salée',kind:'Attaque et bonus liés',description:'Force ×1,5 · la cible gagne +2 % FOR, RAP et CONS par seconde active (maximum +50 %) pendant 3 tours. La lanceuse gagne deux fois ce pourcentage de dégâts sur toutes ses attaques contre cette cible (maximum +100 %). Relançable sans cumul ni remise à zéro ; Coupe-faim peut rompre le lien.'},
    xia:{skill:'Surcharge',kind:'Attaque et surcharge',description:'Force ×1,5 · chaque coup réussi ajoute à la cible 20 % de sa Force initiale et renouvelle les 3 tours de Surcharge. Au cinquième coup (+100 %), KO technique immédiat. Coupe-faim, Détox ou Restauration peuvent dissiper la surcharge.'},
    ziyi:{skill:'Prise mutuelle',kind:'Attaque et dégâts partagés',description:'Force ×1,5 · chaque perte de PV réelle est reproduite à 100 % sur l’autre combattante pendant les 3 tours suivants, sans renvoi du renvoi. Soins inchangés. Détox, Coupe-faim ou Restauration dissipent les deux effets ensemble. Relançable sans cumul.'},
    wendy:{skill:'Shot de tequila',kind:'Attaque et inversion partagée',description:'Force ×1,3 · inverse à 100 % les dégâts et soins des deux combattantes pendant les 3 tours suivants. Les deux effets sont liés : Détox, Coupe-faim ou Restauration peuvent les retirer ensemble. Relançable sans cumul.'},
    valentina:{skill:'Festin maudit',kind:'Attaque et malus partagé',description:'Force ×1,5 · Constitution −40 % pour les deux combattantes pendant les 3 tours suivants, même si le coup est esquivé. Détox bloque et dissipe individuellement le malus. Relançable sans cumul.'},
    ursula:{skill:'Coupe-faim',kind:'Attaque et neutralisation',description:'Force ×1,5 · retire les bonus actifs de la cible et bloque les nouveaux pendant les 3 tours suivants, y compris les bonus de PV manquants. Malus inévitable à l’esquive (sauf Détox), relançable sans cumul.'},
    tamara:{skill:'Météore Burger',kind:'Attaque et intoxication',description:'Force ×1,7 · intoxication : −5 % des PV max à la fin de chacun des 3 tours suivants, même si le coup est esquivé (sauf Détox). Relançable sans cumul.'},
    rina:{skill:'Clone de brume',kind:'Protection',description:'Invoque un clone avec 70 % des PV max pendant 5 tours (activation comprise). Il absorbe les dégâts adverses, le surplus atteint la lanceuse. Non relançable tant qu’il est actif.'}
  });
  const LABELS=[['force','💪 FOR'],['rapidite','⚡ RAP'],['constitution','🛡️ CONS']];
  let classes=[];
  const specialName=id=>window.TDWCombat?.SPECIALS?.[id]?.name || CHARACTER_GUIDE[id].skill;
  const $=id=>document.getElementById(id);
  const safe=s=>String(s).replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const stars=(s)=>'+' .repeat(Math.max(1,Math.min(4,Math.round(s/10))));
  function specTable(stats){
    return `<div class="guide-stat-table" aria-label="Spécialisations des statistiques">${LABELS.map(([id,label],i)=>{
      const value=Array.isArray(stats)?stats[i]:stars(stats[id]);
      const count=value.length;
      const diamonds=Array.from({length:4},(_,index)=>`<span class="guide-diamond ${index<count?'is-filled':'is-empty'}" aria-hidden="true">${index<count?'◆':'◇'}</span>`).join('');
      return `<div class="guide-stat-row"><span class="guide-stat-label">${label}</span><strong class="guide-stat-diamonds" role="img" aria-label="${safe(label)} : ${count} losange${count>1?'s':''} rempli${count>1?'s':''} sur 4">${diamonds}</strong></div>`;
    }).join('')}</div>`;
  }
  function renderClasses(){
    const profiles=window.BellymonEvolution.CLASS_PROFILES;
    return `<div class="guide-section-head"><div><span class="overline">SIX ARCHÉTYPES</span><h3>Les classes</h3><p>Les personnages d’une même classe partagent les mêmes statistiques. Leurs compétences individuelles les distinguent.</p></div><span class="pill">6 CLASSES</span></div>
      <div class="guide-archetype-grid">${Object.entries(profiles).map(([id,profile])=>`<article class="guide-archetype-card panel"><h3>${safe(profile.name)}</h3>${specTable(profile.stats)}<p>PV de base : ${profile.hp}</p><p>${classes.filter(c=>c.archetype===id).map(c=>safe(c.name)).join(' · ')}</p></article>`).join('')}</div>`;
  }
  function renderSkills(){
    return `<div class="guide-section-head"><div><span class="overline">L'ARSENAL DES WAIFUS</span><h3>Les compétences spéciales</h3><p>Chaque personnage possède une compétence spéciale. Découvre ses effets pour choisir la bonne combattante.</p></div><span class="pill">${classes.length} SORTS</span></div>
      <div class="guide-skills-grid">${classes.map(c=>{
        const d=CHARACTER_GUIDE[c.id];
        return `<article class="guide-skill-card panel"><div class="guide-skill-icon" aria-hidden="true">${safe(c.icon)}</div><div class="guide-skill-body"><span class="guide-class-name">${safe(c.name)}</span><h4>${safe(specialName(c.id))}</h4><span class="guide-skill-kind">${safe(d.kind)}</span><p>${safe(d.description)}</p></div></article>`;
      }).join('')}</div>`;
  }
  function show(tab='classes'){
    if(!['classes','competences'].includes(tab))tab='classes';
    document.querySelectorAll('[data-guide-tab]').forEach(btn=>{
      const active=btn.dataset.guideTab===tab;
      btn.classList.toggle('is-selected',active);
      btn.setAttribute('aria-pressed',String(active));
    });
    $('guideContent').innerHTML=tab==='classes'?renderClasses():renderSkills();
  }
  function init({classes:items}){
    classes=items.filter(c=>CHARACTER_GUIDE[c.id]);
    if(!classes.length)throw new Error('Aucune classe pour le Guide.');
    show('classes');
  }
  window.BellymonGuide=Object.freeze({init,show});
})();
