import fs from 'node:fs';
import { chromium } from 'playwright';
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const base=process.env.BRISCOLA_URL||'http://127.0.0.1:4196';
fs.mkdirSync('test-results',{recursive:true});
for(const [name,width,height] of [['desktop',1440,1000],['phone',390,844]]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
 await page.goto(base,{waitUntil:'networkidle'});
 await page.screenshot({path:`test-results/easy-${name}-lobby.png`,fullPage:true});
 await page.getByRole('button',{name:'Play as Pavel against Sid AI'}).click();
 await page.locator('.felt.scene-ready').waitFor();await page.waitForTimeout(900);
 await page.screenshot({path:`test-results/easy-${name}-cards.png`,fullPage:true});
 await page.close();
}
await browser.close();
