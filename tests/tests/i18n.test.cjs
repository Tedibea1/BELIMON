const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const source=file=>fs.readFileSync(path.join(root,file),'utf8');

test('placeholder integrity, preserved game identifiers, locale separate from saves',()=>{
 const context={window:{}};
 vm.runInNewContext(source('js/i18n-dictionary.js'),context);
 const d=context.window.BelimonTranslations;
 assert.ok(Object.keys(d).length>800);
 for(const [fr,en] of Object.entries(d)){
  const placeholders=text=>(text.match(/〚\d+〛/g)||[]).sort();
  assert.deepEqual(placeholders(en),placeholders(fr),fr);
  assert.ok(en.trim(),fr);
 }
 assert.equal(d['Épéiste'],'Swordswoman');
 assert.equal(d['Griffes fatales'],'Fatal Claws');
 assert.equal(d['Sauvegarde effectuée !'],'Game saved!');
 const html=source('index.html');
 assert.ok(html.indexOf('js/i18n-dictionary.js')<html.indexOf('js/i18n.js'));
 assert.ok(html.indexOf('js/i18n.js')<html.indexOf('js/game.js'));
 assert.match(source('js/i18n.js'),/belimon_ui_language_v1/);
 assert.match(source('js/game.js'),/tour_des_waifus_v1_slot_/);
 assert.match(source('js/game.js'),/tour_des_waifus_sauvegardes_v1/);
});
