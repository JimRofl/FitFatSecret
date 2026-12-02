const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');

(async () => {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const filename = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!filename.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
    if (!fs.existsSync(filename)) { res.writeHead(404); res.end(); return; }
    const type = {'.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.svg':'image/svg+xml', '.png':'image/png'}[path.extname(filename)] || 'application/octet-stream';
    res.setHeader('Content-Type', type + '; charset=utf-8');
    res.end(fs.readFileSync(filename));
  }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  let browser;
  try {
    browser = await chromium.launch({channel:'chrome', headless:true});
    const page = await browser.newPage({viewport:{width:390,height:844}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url() + ': ' + r.status()); });
    await page.goto('http://127.0.0.1:' + server.address().port);
    assert.deepEqual(errors, []);
    assert.equal(await page.locator('#appVersion').textContent(), 'ver. 1.60');
    assert.equal(await page.locator('#cheatTop').count(), 0);
    assert.equal(await page.locator('#sex option:checked').textContent(), 'выберите пол');
    for (const id of ['activity','goal']) assert.equal(await page.locator('#'+id+' option:checked').textContent(), 'выберите вариант');
    await page.click('#calculateBtn');
    assert(await page.locator('#formMessage').isVisible());
    await page.click('#languageToggle');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert((await page.locator('#formMessage').textContent()).startsWith('Check your data:'));
    assert.equal(await page.locator('#age').inputValue(), '');
    assert.equal(await page.locator('#age').getAttribute('placeholder'), 'e.g. 39');
    const logo = await page.locator('.brand-logo-wordmark').boundingBox();
    await page.mouse.click(logo.x+5,logo.y+logo.height/2);
    assert.equal(await page.locator('#age').inputValue(), '', 'Outside the scale must not toggle presets');
    await page.click('#logoPreset');
    assert.equal(await page.locator('#age').inputValue(), '44');
    assert.equal(await page.locator('#chest').inputValue(), '116');
    assert.equal(await page.locator('#logoPreset').getAttribute('aria-pressed'), 'true');
    await page.click('#calculateBtn');
    assert(await page.locator('#formBodyContent').isVisible());
    assert.equal(await page.locator('#cassCategories .bmi-row').count(), 3);
    assert.equal(await page.locator('#whrCategories .bmi-row').count(), 6);
    for (const tab of ['formBody','results','goalTab']) {
      if(tab==='results') await page.click('#toBmiBtn');
      if(tab==='goalTab') await page.click('#chooseGoalBtn');
      assert(!/[А-Яа-яЁё]/.test(await page.locator('#tab-'+tab).innerText()), 'Russian text in '+tab);
    }
    await page.click('#toNutrition');
    assert(await page.locator('#nutritionContent').isVisible());
    const calories = await page.evaluate(() => lastResults.calories);
    assert.equal(calories, 2500);
    await page.click('#languageToggle');
    assert.equal(await page.evaluate(() => lastResults.calories), calories);
    assert.equal(await page.locator('#nutritionCards .name').first().textContent(), 'Суточная калорийность');
    await page.click('#languageToggle');
    assert(!/[А-Яа-яЁё]/.test(await page.locator('#tab-nutrition').innerText()));
    for (const width of [320,360,390,768,1280]) {
      await page.setViewportSize({width,height:900});
      const cards = await page.locator('#nutritionCards>.metric').evaluateAll(es => es.map(e => {
        const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {y:r.y,w:r.width,text:s.textAlign,align:s.alignItems,justify:s.justifyContent};
      }));
      assert.equal(cards.length,4);
      assert(cards[0].y<cards[1].y); assert.equal(cards[1].y,cards[2].y);assert.equal(cards[2].y,cards[3].y);
      for (const card of cards) { assert.equal(card.text,'center');assert.equal(card.align,'center');assert.equal(card.justify,'center'); }
      const controls = await page.locator('#languageToggle,#settingsTop').evaluateAll(es => es.map(e => e.getBoundingClientRect().toJSON()));
      assert(controls[0].right <= controls[1].left); assert(Math.abs((controls[0].y+controls[0].height/2)-(controls[1].y+controls[1].height/2))<2);
      assert(await page.evaluate(() => document.documentElement.scrollWidth<=innerWidth), 'overflow at '+width);
    }
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:path.join(root,'tests','nutrition-en.png'),fullPage:true});
    await page.click('[data-tab="calc"]');
    await page.fill('#weight','90');
    await page.click('#languageToggle');
    assert.equal(await page.locator('#weight').inputValue(),'90');
    await page.click('#logoPreset');
    assert.equal(await page.locator('#age').inputValue(),'');
    await page.screenshot({path:path.join(root,'tests','data-ru.png'),fullPage:true});
    await page.click('#languageToggle');await page.reload();
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(await page.locator('#age').inputValue(),'');
    // Capture actual oscillator creation for taps, select changes, and touch swipes.
    await page.evaluate(() => {window.soundCount=0;const old=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){window.soundCount++;return old.call(this)}});
    await page.click('#age');
    await page.waitForTimeout(150);
    const soundAfterTap=await page.evaluate(()=>window.soundCount);assert(soundAfterTap>0);
    await page.evaluate(() => {document.dispatchEvent(new TouchEvent('touchstart',{touches:[new Touch({identifier:1,target:document.body,clientX:250,clientY:200})]}));document.dispatchEvent(new TouchEvent('touchend',{changedTouches:[new Touch({identifier:1,target:document.body,clientX:100,clientY:200})]}))});
    assert((await page.evaluate(()=>window.soundCount))>soundAfterTap);
    // Dictionary editing changes UI copy without touching calculation code.
    await page.evaluate(()=>{PHRASES.btn_calculate.en='Edited button';applyStaticTranslations()});
    assert.equal(await page.locator('#calculateBtn').textContent(),'Edited button');
    const localPage=await browser.newPage();
    await localPage.goto('file:///'+path.join(root,'index.html').replaceAll('\\','/'));
    assert.equal(await localPage.locator('#appVersion').textContent(),'ver. 1.60');
    await localPage.click('#logoPreset');assert.equal(await localPage.locator('#weight').inputValue(),'112');
    await localPage.close();
    const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    mobile.on('pageerror',e=>errors.push(e.message));
    await mobile.goto('http://127.0.0.1:'+server.address().port);
    await mobile.locator('#logoPreset').tap();assert.equal(await mobile.locator('#age').inputValue(),'44');
    await mobile.locator('#logoPreset').tap();assert.equal(await mobile.locator('#age').inputValue(),'');
    const cdp=await mobile.context().newCDPSession(mobile);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:280,y:180}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:120,y:180}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert(await mobile.locator('#tab-formBody').evaluate(e=>e.classList.contains('active')));
    await mobile.close();
    assert.deepEqual(errors, []);
    console.log('PASS: RU/EN static and dynamic screens, errors, data preservation, presets, saved language, sounds, nutrition centering and layout at 320–1280px.');
  } finally { if(browser)await browser.close();server.close(); }
})().catch(error => {console.error(error);process.exitCode=1});
