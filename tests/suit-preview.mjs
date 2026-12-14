import fs from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createDeck, newGame } from '../src/briscola.js';
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const base=process.env.BRISCOLA_URL||'http://127.0.0.1:4198';
fs.mkdirSync('test-results',{recursive:true});
const seed=newGame(['Pavel','Sid Computer'],0), deck=createDeck();
seed.hands[0]=['K-spades','K-clubs','3-hearts'].map(id=>deck.find(c=>c.id===id));
const rest=deck.filter(c=>!seed.hands[0].some(h=>h.id===c.id));seed.hands[1]=rest.splice(0,3);seed.deck=rest;seed.trumpCard=rest.at(-1);seed.trumpSuit=seed.trumpCard.suit;
for(const [name,width,height,fallback] of [['phone',390,844,false],['small',320,568,false],['desktop',1440,1000,false],['fallback',390,844,true]]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({seed,fallback})=>{localStorage.setItem('briscolaSavedGame',JSON.stringify(seed));localStorage.setItem('briscolaSoundEnabled','false');if(fallback){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args);};}},{seed,fallback});
 await page.goto(base,{waitUntil:'networkidle'});await page.getByRole('button',{name:/Return to your unfinished/}).click();
 if(!fallback)await page.locator('.felt.scene-ready').waitFor();
 await page.waitForTimeout(700);
 assert.equal(await page.locator('.your-hand .suit-name').allTextContents().then(x=>x.join(',')),'spades,clubs,hearts');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const sp=page.locator('.your-hand [data-suit="spades"]'),cl=page.locator('.your-hand [data-suit="clubs"]');
 assert.notEqual(await sp.evaluate(e=>getComputedStyle(e).color),await cl.evaluate(e=>getComputedStyle(e).color));
 await page.screenshot({path:`test-results/suits-${name}.png`,fullPage:true});
 await page.getByRole('button',{name:'Settings',exact:true}).click();await page.getByRole('checkbox',{name:/Card point values/}).uncheck();await page.getByRole('button',{name:'Close',exact:true}).click();
 assert.equal(await page.locator('.your-hand .suit-name').count(),3);
 await page.getByRole('button',{name:/Play K of clubs/}).click();
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('briscolaSavedGame')).table[0].card.suit),'clubs');
 assert.deepEqual(errors,[]);await page.close();
}
await browser.close();console.log('PASS suit previews: 3D + fallback, phone/small/desktop, labels with points off, correct clubs play.');
