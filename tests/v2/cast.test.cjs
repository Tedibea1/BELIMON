const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const expected={
 griffeuse:['Anaïs','Assassin'],
 epeiste:['Bethy','Guerrière'],
 occultiste:['Célia','Sorcière'],
 bagarreuse:['Daniela','Tank'],
 pretresse:['Émeline','Soigneuse'],
 archere_arcanique:['Fanny','Mage']
};
test('validated starter identities and lossless 3:4 PNG portraits match their existing class IDs',()=>{
 const context=vm.createContext({window:{}});
 for(const script of ['evolution.js','cast.js']) vm.runInContext(fs.readFileSync(path.join(root,'v2/js',script),'utf8'),context);
 const {BellymonCast:cast,BellymonEvolution:evolution}=context.window;
 for(const [id,[name,role]] of Object.entries(expected)){
  assert.equal(cast.nameFor(id,'old name'),name);
  assert.equal(evolution.profileFor(id).name,role);
  const local=cast.portraitFor(id);
  assert.match(local,/^assets\/characters\/[^/]+\.png$/);
  const png=fs.readFileSync(path.join(root,'v2',local));
  assert.equal(png.subarray(1,4).toString(),'PNG');
  assert.equal(png.readUInt32BE(16),1086);
  assert.equal(png.readUInt32BE(20),1448);
 }
 assert.equal(cast.nameFor('vampire','Vampire'),'Vampire');
 assert.equal(cast.portraitFor('vampire'),'../assets/characters/vampire/commun/E.png');
});
