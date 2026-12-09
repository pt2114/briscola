import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
const baseURL=process.env.BRISCOLA_URL||'http://127.0.0.1:4196';
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser=await chromium.launch({...(fs.existsSync(chrome)?{executablePath:chrome}:{}),headless:true,args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const room=`UI${Date.now().toString(36)}`.toUpperCase().slice(0,12);
const pages=[],errors=[];
fs.mkdirSync('test-results',{recursive:true});
try{
 for(const [name,viewport] of [['Pavel',{width:1440,height:1000}],['Sid',{width:390,height:844}]]){
  const context=await browser.newContext({viewport,permissions:['microphone'],reducedMotion:'reduce'});
  const page=await context.newPage();pages.push(page);page.on('pageerror',e=>{errors.push(e.message);console.log('BROWSER ERROR',e.stack);});
  await page.addInitScript(()=>{window.testMicTracks=[];const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async constraints=>{const stream=await original(constraints);window.testMicTracks.push(...stream.getTracks());return stream;};});
  await page.goto(baseURL,{waitUntil:'networkidle'});
  await page.getByLabel('Your seat').selectOption(name);
  await page.getByLabel('Room code').fill(room);await page.getByRole('button',{name:'Join Room'}).click();
 }
 const [a,b]=pages;
 await Promise.all(pages.map(p=>p.locator('.your-hand .card').first().waitFor()));
 await a.getByRole('button',{name:'Open chat'}).click();await a.getByRole('textbox',{name:'Message',exact:true}).fill('See you at the table, Sid.');await a.getByRole('button',{name:'Send',exact:false}).click();
 await b.getByRole('button',{name:'Open chat'}).click();await b.getByText('See you at the table, Sid.',{exact:true}).waitFor();
 for(const p of pages)await p.getByRole('button',{name:'Close',exact:true}).click();
 await a.getByRole('button',{name:'Start talking',exact:true}).click();await b.getByRole('button',{name:'Join',exact:true}).click();
 await Promise.all(pages.map(p=>p.getByText('Voice connected',{exact:true}).waitFor({timeout:20000})));
 await a.getByRole('button',{name:'Mute',exact:true}).click();assert.equal(await a.evaluate(()=>window.testMicTracks.at(-1).enabled),false);
 await a.getByRole('button',{name:'Unmute',exact:true}).click();assert.equal(await a.evaluate(()=>window.testMicTracks.at(-1).enabled),true);
 for(const [i,p] of pages.entries()){
  const result=await p.evaluate(()=>({wide:document.documentElement.scrollWidth>innerWidth+1,clipped:[...document.querySelectorAll('.your-hand .card,.table-actions button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.bottom>innerHeight+1);}).length}));
  assert(!result.wide&&!result.clipped,`multiplayer ${i} layout: ${JSON.stringify(result)}`);
  await p.screenshot({path:`test-results/multiplayer-${i===0?'desktop':'phone'}.png`,fullPage:true});
 }
 await a.getByRole('button',{name:'Hang up',exact:true}).click();
 await b.getByRole('button',{name:'Start talking',exact:true}).waitFor();
 for(const p of pages)assert(await p.evaluate(()=>window.testMicTracks.every(t=>t.readyState==='ended')));
 const before=await b.locator('.your-hand button').evaluateAll(cards=>cards.map(c=>c.getAttribute('aria-label')));
 await b.reload({waitUntil:'networkidle'});await b.getByLabel('Your seat').selectOption('Sid');await b.getByLabel('Room code').fill(room);await b.getByRole('button',{name:'Join Room'}).click();await b.locator('.your-hand .card').first().waitFor();
 assert.deepEqual(await b.locator('.your-hand button').evaluateAll(cards=>cards.map(c=>c.getAttribute('aria-label'))),before);
 assert.deepEqual(errors,[]);
 console.log('PASS two-browser multiplayer: phone layout with connected voice, real WebRTC handshake, mic mute/unmute and cleanup, chat delivery, same-seat reload recovery, no browser exceptions.');
}catch(error){for(const [i,p] of pages.entries())console.log('Failure page',i,(await p.locator('body').innerText()).slice(-2500));throw error;}finally{await browser.close();}
