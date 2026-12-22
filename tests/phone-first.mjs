import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { newGame, playCard } from '../src/briscola.js';
const base=process.env.BRISCOLA_URL||'http://127.0.0.1:4199';
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const errors=[];
const initial=newGame(['Pavel','Sid Computer'],1);
const seed=playCard(initial,1,initial.hands[1][0].id);
const boxes=page=>page.evaluate(()=>{
 const targets=[...document.querySelectorAll('.your-hand button,.table-actions button,.app-header button,.table-coffee,.table-chip,.reaction-trigger')].filter(e=>e.getBoundingClientRect().width>0);
 return {overflow:document.documentElement.scrollHeight>innerHeight+1||document.documentElement.scrollWidth>innerWidth+1,targets:targets.map(e=>{const r=e.getBoundingClientRect();return {label:e.getAttribute('aria-label')||e.textContent,w:r.width,h:r.height,visible:r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};})};
});
try{
 for(const [name,width,height,fallback]of [['compact',320,568,false],['phone',390,844,false],['browser-bars',375,548,false],['large',430,932,false],['landscape',844,390,false],['fallback',390,664,true]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({seed,fallback})=>{
   localStorage.setItem('briscolaSavedGame',JSON.stringify(seed));localStorage.setItem('briscolaSoundEnabled','false');
   if(fallback){const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.startsWith('webgl')?null:original.call(this,kind,...args);};}
  },{seed,fallback});
  await page.goto(base,{waitUntil:'networkidle'});
  const join=await page.getByRole('button',{name:'Play together',exact:true}).boundingBox();assert(join.y+join.height<height,`${name} primary join without scrolling`);
  if(name==='phone')await page.screenshot({path:'test-results/phone-first-lobby.png',fullPage:true});
  await page.getByRole('button',{name:/Return to your unfinished/}).tap();
  if(!fallback)await page.locator('.felt.scene-ready').waitFor();
  await page.waitForTimeout(400);
  const layout=await boxes(page);assert(!layout.overflow,`${name} overflow`);
  assert(layout.targets.every(t=>t.w>=44&&t.h>=44&&t.visible&&t.hit),`${name}: ${JSON.stringify(layout.targets)}`);
  const hand=await page.locator('.your-hand button').first().boundingBox();assert(hand.width>=82,`${name} readable hand`);
  const banner=await page.locator('.turn-banner').boundingBox();assert(banner.y+banner.height<=hand.y,`${name} turn prompt clear of ranks`);
  // Trump must be wholly visible, separate from the action targets and readable in fallback too.
  assert(await page.locator('.trump-card .card').evaluate(e=>{const r=e.getBoundingClientRect();return [...document.elementsFromPoint(r.x+r.width/2,r.y+10)].some(n=>n===e||e.contains(n));}));
  await page.screenshot({path:`test-results/phone-first-${name}.png`});
  await page.getByRole('button',{name:'More table options'}).tap();
  await page.getByRole('button',{name:'How to play',exact:true}).tap();
  await page.getByRole('dialog',{name:'Your table',exact:true}).waitFor({state:'detached'});await page.getByRole('dialog',{name:'The house rules.',exact:true}).getByRole('button',{name:'Close',exact:true}).tap();
  await page.getByRole('button',{name:'More table options'}).tap();await page.getByRole('button',{name:'New game',exact:true}).tap();await page.getByRole('dialog',{name:'Your table',exact:true}).waitFor({state:'detached'});await page.getByRole('button',{name:'Keep playing'}).tap();
  await page.waitForFunction(()=>document.body.style.overflow==='');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).id),seed.id);
  if(name==='phone'){
   await page.setViewportSize({width:844,height:390});await page.waitForTimeout(400);assert(!(await boxes(page)).overflow);
   await page.setViewportSize({width:390,height:664});await page.waitForTimeout(400);assert((await boxes(page)).targets.every(t=>t.visible&&t.hit));
   // Simulated home indicator + notch geometry in a standalone display.
   await page.locator('.app').evaluate(el=>{el.style.setProperty('--phone-top','47px');el.style.setProperty('--phone-bottom','34px');});await page.waitForTimeout(400);
   assert((await boxes(page)).targets.every(t=>t.visible&&t.hit),'safe area controls');
   await page.locator('.app').evaluate(el=>{el.style.removeProperty('--phone-top');el.style.removeProperty('--phone-bottom');});
  }
  const chosen=await page.locator('.your-hand button').first().getAttribute('data-card');
  await page.locator('.your-hand button').first().tap();
  await page.waitForFunction(id=>!JSON.parse(localStorage.getItem('briscolaSavedGame')).hands[0].some(c=>c.id===id),chosen);
  console.log('PASS phone-first touch, hit targets, menu, viewport:',name);
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
