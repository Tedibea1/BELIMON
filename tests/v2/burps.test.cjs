const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('nine existing sounds, non-repeating random playback and volume/visibility controls',()=>{
 const all=new Map(),plays=[],listeners={};
 class FakeAudio{
  constructor(src){this.src=src;this.paused=true;this.volume=0;this.currentTime=5;all.set(src,this);}
  addEventListener(){}
  play(){this.paused=false;plays.push(this.src);return Promise.resolve();}
  pause(){this.paused=true;}
 }
 const document={hidden:false,addEventListener:(name,fn)=>listeners[name]=fn};
 const math=Object.create(Math);let random=.9999;math.random=()=>random;
 const ctx={Audio:FakeAudio,document,window:{},Math:math,localStorage:{getItem:()=>null,setItem(){}},
  performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){},console};
 vm.runInNewContext(read('v2/js/audio.js'),ctx);
 const api=ctx.window.BellymonAudio;
 const ids=Array.from({length:9},(_,i)=>'../assets/audio/burps/rot_'+String(i+1).padStart(2,'0')+'.mp3');
 assert.ok(ids.every(id=>all.has(id)&&fs.statSync(path.join(root,'v2',id)).size>0));
 api.playEffect('burp');assert.equal(plays.length,0,'locked audio must stay silent');
 api.update({music:false});api.unlock();api.playEffect('burp');assert.equal(plays.at(-1),ids[8],'the first draw can select all nine');
 random=0;
 for(let i=0;i<18;i++){const last=plays.at(-1);api.playEffect('burp');assert.notEqual(plays.at(-1),last);assert.ok(all.get(last).paused);}
 assert.equal(new Set(plays).size,9);
 assert.equal(all.get(plays.at(-1)).currentTime,0);
 api.update({sfxVolume:50});assert.equal(all.get(plays.at(-1)).volume,.425);
 api.update({sfx:false});assert.ok(all.get(plays.at(-1)).paused);
 let before=plays.length;api.playEffect('burp');assert.equal(plays.length,before);
 api.update({sfx:true,sfxVolume:0});api.playEffect('burp');assert.equal(plays.length,before);
 api.update({sfxVolume:50});api.playEffect('burp');assert.equal(plays.length,before+1);
 document.hidden=true;listeners.visibilitychange();assert.ok(all.get(plays.at(-1)).paused);
 before=plays.length;api.playEffect('burp');assert.equal(plays.length,before);
});

test('successful meals schedule one burp even on level-up; failed saves do not',async()=>{
 const code=read('v2/js/game.js');
 const feed=code.slice(code.indexOf('  async function commitFeed('),code.indexOf('  function closeHeroDetail('));
 for(const evolves of [false,true]){
  const calls=[],timers=[];
  const slot={id:'a',data:{waifus:[{id:'h'}],food:{small:2,large:0},tower:{event:null}}};
  const context={STATE:{slots:new Map([['a',slot]]),currentId:'a',selectedFoodType:'small'},clone:x=>JSON.parse(JSON.stringify(x)),
   EVOLUTION:{applyFeed:()=>({hero:{id:'h'},food:{small:1,large:0},plan:{evolves,consumed:1,earned:5,levelAfter:2,remaining:0}})},
   nowISO:()=>'',saveSlot:async()=>{},$:()=>({}),renderGame(){},AUDIO:{playEffect:x=>calls.push(x)},MOTION:null,
   setTimeout:(fn,delay)=>timers.push({fn,delay}),showToast(){},refreshFeedForm(){},console:{error(){}}};
  const commit=vm.runInNewContext(feed+'\ncommitFeed',context);
  await commit({slotId:'a',heroId:'h',type:'small',quantity:1});
  assert.deepEqual(calls,[evolves?'evolution':'feed']);
  assert.equal(timers.length,1);assert.equal(timers[0].delay,evolves?430:100);timers[0].fn();assert.equal(calls.at(-1),'burp');
  calls.length=0;timers.length=0;context.saveSlot=async()=>{throw Error('save blocked');};
  await commit({slotId:'a',heroId:'h',type:'small',quantity:1});assert.equal(calls.length,0);assert.equal(timers.length,0);
 }
 assert.match(code,/audioPreviewBtn[^\n]+AUDIO\.playEffect\('burp'\)/);
});

test('claiming previously earned XP without food plays evolution sound but no meal burp',async()=>{
 const code=read('v2/js/game.js');
 const feed=code.slice(code.indexOf('  async function commitFeed('),code.indexOf('  function closeHeroDetail('));
 const calls=[],timers=[];
 const slot={id:'a',data:{waifus:[{id:'h'}],food:{small:0,large:0},tower:{event:null}}};
 const context={STATE:{slots:new Map([['a',slot]]),currentId:'a',selectedFoodType:'small'},clone:x=>JSON.parse(JSON.stringify(x)),
  EVOLUTION:{applyFeed:()=>({hero:{id:'h'},food:{small:0,large:0},plan:{evolves:true,consumed:0,earned:0,levelAfter:2,remaining:75}})},
  nowISO:()=>'',saveSlot:async()=>{},$:()=>({}),renderGame(){},AUDIO:{playEffect:x=>calls.push(x)},MOTION:null,
  setTimeout:(fn,delay)=>timers.push({fn,delay}),showToast(){},refreshFeedForm(){},console:{error(){}}};
 const commit=vm.runInNewContext(feed+'\ncommitFeed',context);
 await commit({slotId:'a',heroId:'h',type:'small',quantity:0});
 assert.deepEqual(calls,['evolution']);assert.deepEqual(timers,[]);
});
