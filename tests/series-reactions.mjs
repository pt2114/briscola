import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {newSeriesGame} from '../src/series.js';
import {playCard,collectTrick} from '../src/briscola.js';
const base=process.env.BRISCOLA_URL||'http://127.0.0.1:4200';
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const errors=[];
async function open(seed,width=390,height=844){
 const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(seed=>{
  localStorage.setItem('briscolaSavedGame',JSON.stringify(seed));localStorage.setItem('briscolaSoundEnabled','true');
  window.playedAudio=[];HTMLMediaElement.prototype.play=function(){window.playedAudio.push(this.src);return Promise.resolve();};
 },seed);
 await page.goto(base,{waitUntil:'networkidle'});await page.getByRole('button',{name:/Return to your unfinished/}).tap();return page;
}
async function clearEgg(page){const e=page.locator('.legend-dismiss');if(await e.count())await e.tap();await page.locator('.legend-takeover').waitFor({state:'detached'});}
try{
 for(const person of ['Pavel','Sid']){
  const page=await open(newSeriesGame([person,person==='Sid'?'Pavel Computer':'Sid Computer'],0),320,568);
  await page.getByRole('button',{name:`${person} reactions`,exact:true}).tap();
  assert.equal(await page.locator('.reaction-choices button').count(),4);
  await page.waitForTimeout(350);await page.screenshot({path:`test-results/reactions-${person.toLowerCase()}.png`});
  const choice=person==='Sid'?'Mr. Freeze!':'Pablo El Diablo!';
  await page.getByRole('button',{name:choice,exact:false}).tap();
  await page.locator('.personal-reaction').waitFor();
  assert((await page.locator('.personal-reaction').innerText()).includes(choice));
  assert.equal(await page.locator('.legend-takeover').count(),0);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('briscolaClubLegends')||'[]').length),0);
  assert((await page.evaluate(()=>window.playedAudio)).some(s=>s.includes(person==='Sid'?'mr-freeze':'pablo-el-diablo')));
  await page.getByRole('button',{name:`${person} reactions`,exact:true}).tap();
  assert(await page.locator('.reaction-choices button').first().isDisabled());
  await page.getByRole('button',{name:'Close',exact:true}).tap();
  await page.getByRole('button',{name:'Mute sound',exact:true}).tap();await page.waitForTimeout(4100);
  const before=await page.evaluate(()=>window.playedAudio.length);
  await page.getByRole('button',{name:`${person} reactions`,exact:true}).tap();await page.locator('.reaction-choices button').last().tap();
  assert.equal(await page.evaluate(()=>window.playedAudio.length),before);
  await page.screenshot({path:`test-results/series-${person.toLowerCase()}-phone.png`});
  await page.close();
 }
 // Exercise phone autoplay rejection with actual decoded audio, not a play() stub.
 const audioPage=await open(newSeriesGame(['Pavel','Sid Computer'],0));
 await audioPage.evaluate(()=>{
  window.bufferStarts=0;window.bufferStops=0;
  const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.start=function(...args){window.bufferStarts++;return start.apply(this,args);};
  AudioBufferSourceNode.prototype.stop=function(...args){window.bufferStops++;return stop.apply(this,args);};
  HTMLMediaElement.prototype.play=()=>Promise.reject(new DOMException('Autoplay blocked','NotAllowedError'));
 });
 await audioPage.getByRole('button',{name:'Pavel reactions',exact:true}).tap();
 await audioPage.getByRole('button',{name:'Pablo El Diablo!',exact:false}).tap();
 await audioPage.waitForFunction(()=>window.bufferStarts>0);
 await audioPage.getByRole('button',{name:'Mute sound',exact:true}).tap();
 assert((await audioPage.evaluate(()=>window.bufferStops))>0);
 await audioPage.close();
 // Use an actual game's last pending trick to exercise the UI settlement effect.
 let g;
 do {
  g=newSeriesGame(['Pavel','Sid Computer'],0);
  while(true){
   g=playCard(g,g.turn,g.hands[g.turn][0].id);
   if(g.pendingTrick){if(g.deck.length===0&&g.hands.every(h=>h.length===0))break;g=collectTrick(g);}
  }
 } while(collectTrick(g).result.tie);
 // 1–1 guarantees a champion regardless of which side won this random game.
 g.series={...g.series,wins:[1,1],round:3};
 const page=await open(g,320,568);
 await page.locator('.series-champion').waitFor();await clearEgg(page);
 assert((await page.locator('.series-champion').innerText()).includes('wins the match!'));
 assert(await page.getByRole('button',{name:'New match',exact:false}).evaluate(e=>{const r=e.getBoundingClientRect();return r.y>=0&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
 await page.screenshot({path:'test-results/series-champion-phone.png'});
 const record=await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('briscolaHeadToHeadRecords')))[0]);assert.equal(record.matches,1);
 await page.getByRole('button',{name:'New match',exact:false}).tap();
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).series.wins),[0,0]);
 await page.close();
 // A completed first round and a tie are resumable, without scoring twice.
 for(const tie of [false,true]){
  const finished=collectTrick(g);finished.series={...g.series,wins:[0,0],round:1};
  if(tie){finished.scores=[60,60];finished.result={tie:true,scores:[60,60]};finished.winner='Tie';}
  const p=await open(finished);await clearEgg(p);
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')));
  assert.equal(saved.series.wins.reduce((a,b)=>a+b),tie?0:1);
  await p.reload({waitUntil:'networkidle'});await p.getByRole('button',{name:/Return to your unfinished/}).tap();await clearEgg(p);
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).series),saved.series);
  await p.getByRole('button',{name:tie?'Replay game':'Next game',exact:false}).tap();
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).series.wins),saved.series.wins);
  await p.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS phone reactions, original clips, cooldown, mute, no discovery spoilers; champion, new match, next game, tie replay and inter-round reload.');
}finally{await browser.close();}
