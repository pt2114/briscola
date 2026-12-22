import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
const baseURL=process.env.BRISCOLA_URL||'http://127.0.0.1:4196';
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser=await chromium.launch({...(fs.existsSync(chrome)?{executablePath:chrome}:{}),headless:true,args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});

const pages=[],errors=[];
const greeting=`See you at the table, Sid. ${Date.now()}`;
const reply=`Phone reply. ${Date.now()}`;
fs.mkdirSync('test-results',{recursive:true});
try{
 for(const [name,viewport] of [['Pavel',{width:320,height:568}],['Sid',{width:390,height:844}]]){
  const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,permissions:['microphone'],reducedMotion:'reduce'});
  const page=await context.newPage();pages.push(page);page.on('pageerror',e=>{errors.push(e.message);console.log('BROWSER ERROR',e.stack);});
  await page.addInitScript(()=>{window.playedAudio=[];const originalPlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.playedAudio.push(this.src);return originalPlay.call(this);};window.testMicTracks=[];const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async constraints=>{const stream=await original(constraints);window.testMicTracks.push(...stream.getTracks());return stream;};});
  await page.goto(baseURL,{waitUntil:'networkidle'});
  await page.getByLabel('Your seat').selectOption(name);
  assert.equal(await page.getByLabel('Room code').count(),0);await page.getByRole('button',{name:'Play together',exact:true}).click();
 }
 const [a,b]=pages;
 await Promise.all(pages.map(p=>p.locator('.your-hand .card').first().waitFor()));
 await a.getByRole('button',{name:'Pavel reactions',exact:true}).tap();await a.getByRole('button',{name:'Pablo El Diablo!',exact:false}).tap();
 await Promise.all(pages.map(p=>p.locator('.personal-reaction').filter({hasText:'Pablo El Diablo!'}).waitFor()));
 for(const p of pages)assert((await p.evaluate(()=>window.playedAudio)).some(s=>s.includes('pablo-el-diablo')));
 await a.getByRole('button',{name:'Mute sound',exact:true}).tap();
 const mutedBefore=await a.evaluate(()=>window.playedAudio.length);
 await b.getByRole('button',{name:'Sid reactions',exact:true}).tap();await b.getByRole('button',{name:'Mr. Freeze!',exact:false}).tap();
 await Promise.all(pages.map(p=>p.locator('.personal-reaction').filter({hasText:'Mr. Freeze!'}).waitFor()));
 assert.equal(await a.evaluate(()=>window.playedAudio.length),mutedBefore);
 assert((await b.evaluate(()=>window.playedAudio)).some(s=>s.includes('mr-freeze')));
 await a.getByRole('button',{name:'Enable sound',exact:true}).tap();
 await a.getByRole('button',{name:'Open chat'}).click();await a.getByRole('textbox',{name:'Message',exact:true}).fill(greeting);await a.getByRole('button',{name:'Send',exact:false}).click();
 await b.getByRole('button',{name:'Open chat'}).click();await b.getByText(greeting,{exact:true}).waitFor();
 await b.setViewportSize({width:390,height:400});
 await b.getByRole('textbox',{name:'Message',exact:true}).focus();
 await b.waitForTimeout(250);
 assert(await b.getByRole('textbox',{name:'Message',exact:true}).evaluate(el=>{const r=el.getBoundingClientRect();return r.y>=0&&r.bottom<=visualViewport.height;}),'chat stays above reduced keyboard viewport');
 await b.getByRole('textbox',{name:'Message',exact:true}).fill(reply);await b.getByRole('button',{name:/Send/}).tap();
 await a.getByText(reply,{exact:true}).waitFor();
 await b.setViewportSize({width:390,height:844});
 for(const p of pages)await p.getByRole('button',{name:'Close',exact:true}).click();
 await a.getByRole('button',{name:'Start talking',exact:true}).click();await b.getByRole('button',{name:'Join',exact:true}).click();
 await Promise.all(pages.map(p=>p.locator('.voice-connected').waitFor({timeout:20000})));
 await a.getByRole('button',{name:'Mute',exact:true}).click();assert.equal(await a.evaluate(()=>window.testMicTracks.at(-1).enabled),false);
 await a.getByRole('button',{name:'Unmute',exact:true}).click();assert.equal(await a.evaluate(()=>window.testMicTracks.at(-1).enabled),true);
 for(const [i,p] of pages.entries()){
  const result=await p.evaluate(()=>({wide:document.documentElement.scrollWidth>innerWidth+1,clipped:[...document.querySelectorAll('.your-hand .card,.table-actions button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.bottom>innerHeight+1);}).length}));
  assert(!result.wide&&!result.clipped,`multiplayer ${i} layout: ${JSON.stringify(result)}`);
  const targets=await p.locator('.table-actions button').evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().width>0).map(e=>{const r=e.getBoundingClientRect();return {label:e.textContent,w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};}));
  assert(targets.every(t=>t.w>=44&&t.h>=44&&t.hit),JSON.stringify(targets));
  await p.screenshot({path:`test-results/multiplayer-${i===0?'small-phone':'phone'}.png`,fullPage:true});
 }
 await a.getByRole('button',{name:'Hang up',exact:true}).click();
 await b.getByRole('button',{name:'Start talking',exact:true}).waitFor();
 for(const p of pages)assert(await p.evaluate(()=>window.testMicTracks.every(t=>t.readyState==='ended')));
 const before=await b.locator('.your-hand button').evaluateAll(cards=>cards.map(c=>c.getAttribute('aria-label')));
 await b.reload({waitUntil:'networkidle'});assert.equal(await b.getByLabel('Your seat').inputValue(),'Sid');await b.getByRole('button',{name:'Play together',exact:true}).click();await b.locator('.your-hand .card').first().waitFor();
 assert.deepEqual(await b.locator('.your-hand button').evaluateAll(cards=>cards.map(c=>c.getAttribute('aria-label'))),before);
 // Same personal table on a new device: an active seat needs an explicit move.
 const pavelHand=await a.locator('.your-hand button').evaluateAll(cards=>cards.map(c=>c.getAttribute('aria-label')));
 const otherDevice=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const c=await otherDevice.newPage();await c.goto(baseURL,{waitUntil:'networkidle'});
 await c.getByRole('button',{name:'Play together',exact:true}).click();
 await c.getByRole('button',{name:'Use this device instead'}).waitFor();
 assert.equal(await c.locator('.your-hand .card').count(),0);
 await c.getByRole('button',{name:'Use this device instead'}).click();
 await c.locator('.your-hand .card').first().waitFor();
 assert.deepEqual(await c.locator('.your-hand button').evaluateAll(cards=>cards.map(c=>c.getAttribute('aria-label'))),pavelHand);
 await a.getByText('Your seat moved to another tab. Continue playing there, or rejoin here.',{exact:true}).waitFor();
 await otherDevice.close();
 await b.getByText('Reconnecting to your table…',{exact:true}).waitFor();
 const freshDevice=await browser.newContext({reducedMotion:'reduce'});const d=await freshDevice.newPage();
 await d.goto(baseURL,{waitUntil:'networkidle'});await d.getByRole('button',{name:'Play together',exact:true}).click();
 await d.locator('.your-hand .card').first().waitFor();
 assert.deepEqual(await d.locator('.your-hand button').evaluateAll(cards=>cards.map(c=>c.getAttribute('aria-label'))),pavelHand);
 await freshDevice.close();
 assert.deepEqual(errors,[]);
 console.log('PASS two-browser multiplayer: phone layout with connected voice, real WebRTC handshake, mic mute/unmute and cleanup, chat delivery, same-seat reload recovery, no browser exceptions.');
}catch(error){for(const [i,p] of pages.entries())console.log('Failure page',i,(await p.locator('body').innerText()).slice(-2500));throw error;}finally{await browser.close();}
