import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { newGame } from '../src/briscola.js';
import { LEGENDS } from '../src/personality.js';
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const base=process.env.BRISCOLA_URL||'http://127.0.0.1:4207';
fs.mkdirSync('test-results',{recursive:true});
try {
 for(const [name,width,height] of [['phone',390,844],['small',320,568],['desktop',1440,1000],['landscape',844,390]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:name==='small'?'reduce':'no-preference'});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(ids=>{localStorage.setItem('briscolaClubLegends',JSON.stringify(ids));localStorage.setItem('briscolaSoundEnabled','false');window.audioPlays=0;HTMLMediaElement.prototype.play=function(){window.audioPlays++;return Promise.resolve();};},LEGENDS.map(l=>l.id));
  await page.goto(base,{waitUntil:'networkidle'});
  for(const title of ['Mr. Freeze!','ACE OF SPADES']){
   await page.getByRole('button',{name:/Club legends/}).click();
   await page.getByRole('button',{name:new RegExp(title+' Tap to relive')}).click();
   const overlay=page.locator('.legend-takeover');await overlay.waitFor();await page.waitForFunction(()=>{const img=document.querySelector('.legend-takeover img');return img?.complete&&img.naturalWidth>0;},null,{timeout:3500});await page.waitForTimeout(350);
   const box=await overlay.boundingBox();assert.deepEqual(box,{x:0,y:0,width,height});
   assert(await overlay.locator('img').evaluate(el=>el.complete&&el.naturalWidth>0));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.screenshot({path:`test-results/legend-${title.startsWith('Mr')?'freeze':'ace'}-${name}.png`});
   await page.keyboard.press('Tab');assert(await page.locator('.legend-dismiss').evaluate(el=>el===document.activeElement));
   if(title.startsWith('Mr'))await overlay.click({position:{x:width/2,y:height/2}});else await page.keyboard.press('Escape');
   await overlay.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
  }
  assert.equal(await page.evaluate(()=>window.audioPlays),0);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS full-screen photos, tap/Escape, focus, mute:',name);
 }
 // Actual Ace trigger, no hidden keyboard play, automatic return, saved hand preserved.
 const seed=newGame(['Pavel','Sid Computer'],0);
 for(const zone of [seed.deck,...seed.hands]){const i=zone.findIndex(c=>c.id==='A-spades');if(i>=0){[seed.hands[0][0],zone[i]]=[zone[i],seed.hands[0][0]];break;}}
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await page.addInitScript(game=>{localStorage.setItem('briscolaSavedGame',JSON.stringify(game));localStorage.setItem('briscolaSoundEnabled','true');window.audioSources=[];HTMLMediaElement.prototype.play=function(){window.audioSources.push(this.src);return Promise.resolve();};},seed);
 await page.goto(base,{waitUntil:'networkidle'});await page.getByRole('button',{name:/Return to your unfinished/}).click();
 await page.getByRole('button',{name:/Play A of spades/}).click();await page.locator('.legend-takeover').waitFor();
 assert((await page.evaluate(()=>window.audioSources)).some(s=>s.endsWith('/audio/ace-of-spades-chant.m4a')));
 await page.keyboard.press('1');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).table.filter(p=>p.playerIndex===0).length),1);
 await page.locator('.legend-takeover').waitFor({state:'detached',timeout:7000});
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).id),seed.id);
 assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
 console.log('PASS actual Ace trigger, original audio, keyboard guard, automatic return, hand preserved');
 await page.close();
} finally {await browser.close();}
