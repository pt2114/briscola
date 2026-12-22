import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { newGame } from '../src/briscola.js';
const baseURL=process.env.BRISCOLA_URL||'http://127.0.0.1:4196';
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser=await chromium.launch({...(fs.existsSync(chrome)?{executablePath:chrome}:{}),headless:true});
fs.mkdirSync('test-results',{recursive:true});
const errors=[];
async function fits(page,label){
 const r=await page.evaluate(()=>{
  const visible=[...document.querySelectorAll('.your-hand .card,.nameplate,.scoreboard,.table-actions button,.app-header button,.played .card')].filter(el=>el.getBoundingClientRect().width>0);
  return {overflow:document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1,clipped:visible.filter(el=>{const b=el.getBoundingClientRect();return b.x<0||b.right>innerWidth+1||b.y<0||b.bottom>innerHeight+1;}).map(el=>el.outerHTML.slice(0,120))};
 });
 assert(!r.overflow&&!r.clipped.length,`${label}: ${JSON.stringify(r)}`);
}
const seed=newGame(['Pavel','Sid Computer'],0);
// Ensure an Ace of Spades event is covered without granting a test hook in production.
const zones=[seed.deck,...seed.hands];
for(const zone of zones){const i=zone.findIndex(c=>c.id==='A-spades');if(i>=0){[seed.hands[0][0],zone[i]]=[zone[i],seed.hands[0][0]];break;}}
for(const [name,width,height] of [['desktop',1440,1000],['phone',390,844],['small-phone',320,568],['landscape',844,390]]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(game=>{if(!localStorage.getItem('briscolaSavedGame'))localStorage.setItem('briscolaSavedGame',JSON.stringify(game));window.audioPlays=0;HTMLMediaElement.prototype.play=function(){window.audioPlays++;return Promise.resolve();};},seed);
 await page.goto(baseURL,{waitUntil:'networkidle'});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${name} lobby width`);
 await page.screenshot({path:`test-results/${name}-lobby.png`,fullPage:true});
 await page.getByRole('button',{name:'Return to your unfinished game',exact:false}).click();
 await fits(page,`${name} table`);
 await page.screenshot({path:`test-results/${name}-game.png`,fullPage:true});
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 await page.getByRole('checkbox',{name:/Education Mode/}).check();
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await fits(page,`${name} education mode`);
 await page.getByRole('button',{name:'Mute sound',exact:true}).click();
 await page.getByRole('button',{name:'Stacked',exact:false}).click();
 await page.getByRole('button',{name:'Play A of spades',exact:false}).click();
 assert.equal(await page.evaluate(()=>window.audioPlays),0,`${name}: muted Easter eggs`);
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('briscolaClubLegends')||'[]').includes('ace'));
 await page.waitForTimeout(1500);
 await fits(page,`${name} after trick`);
 const id=await page.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).id);
 await page.reload({waitUntil:'networkidle'});
 await page.getByRole('button',{name:'Return to your unfinished game',exact:false}).click();
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).id),id);
 // New game must be deliberate; cancel does not lose the hand.
 if(await page.getByRole('button',{name:'More table options'}).isVisible())await page.getByRole('button',{name:'More table options'}).click();
 await page.getByRole('button',{name:'New game',exact:true}).click();
 await page.getByRole('button',{name:'Keep playing',exact:true}).click();
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).id),id);
 if(name==='phone'){
  for(let n=0;n<2;n++){
   for(let turn=0;turn<21;turn++){
    await page.waitForFunction(()=>document.querySelector('.winner')||document.querySelector('.your-hand button:not([disabled])'),null,{timeout:10000});
    if(await page.locator('.winner').count())break;
    await page.locator('.your-hand button:not([disabled])').first().click();
    await page.waitForTimeout(120);
   }
   await page.locator('.winner').waitFor({state:'visible',timeout:10000});
   const g=await page.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')));
   assert.equal(g.scores[0]+g.scores[1],120);
   const records=await page.evaluate(()=>JSON.parse(localStorage.getItem('briscolaHeadToHeadRecords')));
   assert.equal(Object.values(records).reduce((n,r)=>n+r.games,0),n+1);
   await fits(page,'phone result');
   if(n===0)await page.getByRole('button',{name:/Next game|Replay game|New match/,exact:false}).click();
  }
  await page.screenshot({path:'test-results/phone-result.png',fullPage:true});
 }
 console.log(`PASS ${name}: layout, coaching, muted celebrations, ace unlock, saved hand, cancel restart`);
 await page.close();
}
assert.deepEqual(errors,[]);
await browser.close();
console.log('PASS two complete solo games, 120 points, persistent match records, no browser exceptions.');
