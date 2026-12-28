/* Approved V2 starter cast. The stable identifiers still select combat skills and save data. */
(() => {
  'use strict';
  const names=Object.freeze({
    griffeuse:'Anaïs', epeiste:'Bethy', occultiste:'Célia',
    bagarreuse:'Daniela', pretresse:'Émeline', archere_arcanique:'Fanny'
  });
  const hasStarter=id=>Object.hasOwn(names,id);
  const nameFor=(id,legacyName)=>hasStarter(id)?names[id]:legacyName;
  const portraitFor=id=>hasStarter(id)?`assets/characters/${id}.png`:`../assets/characters/${id}/commun/E.png`;
  window.BellymonCast=Object.freeze({nameFor,portraitFor});
})();
