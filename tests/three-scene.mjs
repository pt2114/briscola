import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { newGame } from '../src/briscola.js';
const base=process.env.BRISCOLA_URL||'http://127.0.0.1:4196';
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser=await chromium.launch({...(fs.existsSync(chrome)?{executablePath:chrome}:{}),headless:true});
const errors=[];fs.mkdirSync('test-results',{recursive:true});
const seed=newGame(['Pavel','Sid Computer'],0);
async function open(options={}){
 const page=await browser.newPage(options);page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(g=>{
  localStorage.setItem('briscolaSavedGame',JSON.stringify(g));localStorage.setItem('briscolaSoundEnabled','false');
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){const c=original.call(this,type,...args);if(type==='webgl2'&&c)window.sceneGL=c;return c;};
  window.draws=0;const draw=WebGL2RenderingContext.prototype.drawElements;
  WebGL2RenderingContext.prototype.drawElements=function(...args){window.draws++;return draw.apply(this,args);};
 },seed);
 await page.goto(base,{waitUntil:'networkidle'});return page;
}
const page=await open({viewport:{width:1440,height:1000}});
await page.getByRole('button',{name:/Return to your unfinished/}).click();
await page.locator('.felt.scene-ready').waitFor();await page.waitForTimeout(1500);
assert(await page.evaluate(()=>window.draws>0),'Real WebGL geometry is rendered');
const idle=await page.evaluate(()=>window.draws);await page.waitForTimeout(650);assert.equal(await page.evaluate(()=>window.draws),idle,'Idle scene does not burn frames');
await page.locator('.your-hand button').first().hover();await page.waitForTimeout(300);assert(await page.evaluate(()=>window.draws)>idle,'Hover animates mesh');
await page.mouse.move(5,5);await page.waitForTimeout(600);
await page.screenshot({path:'test-results/three-desktop-table.png'});
// Both tabletop rituals are accessible via actual buttons, including touch-sized targets.
for(let n=0;n<3;n++)await page.getByRole('button',{name:'Have a table espresso',exact:true}).click();
for(let n=0;n<7;n++)await page.getByRole('button',{name:'Tap the lucky club chips',exact:true}).click();
assert(await page.evaluate(()=>['espresso','lucky'].every(x=>JSON.parse(localStorage.getItem('briscolaClubLegends')).includes(x))));
await page.getByRole('button',{name:'Settings',exact:true}).click();
await page.getByRole('button',{name:'Golden hour',exact:true}).click();
await page.getByRole('checkbox',{name:/Card point values/}).uncheck();
await page.getByRole('button',{name:'Close',exact:true}).click();
assert.equal(await page.locator('.your-hand [data-show-points="false"]').count(),3);
await page.waitForTimeout(600);await page.screenshot({path:'test-results/three-golden-table.png'});
// Context loss is recoverable and never removes the user's HTML input or game state.
await page.evaluate(()=>{window.loss=window.sceneGL.getExtension('WEBGL_lose_context');window.loss.loseContext();});
await page.waitForFunction(()=>!document.querySelector('.felt').classList.contains('scene-ready'));
assert.equal(await page.locator('.your-hand button').count(),3);
assert.notEqual(await page.locator('.your-hand .corner').first().evaluate(el=>getComputedStyle(el).visibility),'hidden');
await page.keyboard.press('1');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).hands[0].length===2);
await page.waitForTimeout(250);await page.evaluate(()=>window.loss.restoreContext());await page.locator('.felt.scene-ready').waitFor();
await page.waitForTimeout(2200);
// Leaving disposes the canvas/context; returning creates a healthy one and keeps the hand.
await page.getByRole('button',{name:'The club',exact:true}).click();await page.getByRole('button',{name:'Back to the club',exact:true}).click();
assert.equal(await page.locator('.table-scene canvas').count(),0);
await page.getByRole('button',{name:/Return to your unfinished/}).click();await page.locator('.felt.scene-ready').waitFor();await page.close();
for(const [name,width,height]of [['phone',390,844],['small',320,568],['landscape',844,390]]){
 const p=await open({viewport:{width,height},reducedMotion:'reduce',isMobile:true,hasTouch:true});
 await p.getByRole('button',{name:/Return to your unfinished/}).click();await p.locator('.felt.scene-ready').waitFor();await p.waitForTimeout(650);
 assert(await p.evaluate(()=>window.draws>0));
 const before=await p.evaluate(()=>window.draws);await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>window.draws),before);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight));
 if(name!=='landscape'){await p.getByRole('button',{name:'Have a table espresso',exact:true}).tap();}
 await p.screenshot({path:`test-results/three-${name}-table.png`});
 await p.locator('.your-hand button').first().tap();await p.waitForTimeout(150);
 await p.screenshot({path:`test-results/three-${name}-played.png`});
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).hands[0].length),2);
 await p.close();
}
const fallback=await browser.newPage({viewport:{width:390,height:844}});fallback.on('pageerror',e=>errors.push(e.message));
await fallback.addInitScript(g=>{localStorage.setItem('briscolaSavedGame',JSON.stringify(g));const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:original.call(this,type,...args);};},seed);
await fallback.goto(base);await fallback.getByRole('button',{name:/Return to your unfinished/}).click();await fallback.waitForTimeout(650);
assert.equal(await fallback.locator('.felt.scene-ready').count(),0);await fallback.locator('.your-hand button').first().click();
assert.equal(await fallback.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).hands[0].length),2);
await fallback.close();await browser.close();assert.deepEqual(errors,[]);
console.log('PASS Three.js: actual GPU draws, idle sleep, hover, two rituals, theme/points, context loss/recovery, disposal/reentry, 3 mobile layouts, reduced motion, touch, keyboard and no-WebGL fallback.');
