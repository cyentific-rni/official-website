// Serve the built site entirely through Playwright. No public requests or real signups.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import axe from 'axe-core';
import { mkdirSync } from 'node:fs';
import { resolve, sep } from 'node:path';

const root = resolve(process.argv[2] || 'dist');
const fallback = process.argv.includes('--fallback');
const homepage = 'https://cyentific.eu';
const gateway = 'https://signup.cyentific.eu/v1/waitlist';
const requests = [];
const errors = [];
let status = 202;
mkdirSync('test-results', {recursive: true});
const browser = await chromium.launch({channel:'chrome', headless:true});
try {
  const page = await browser.newPage({viewport:{width:1440,height:960},serviceWorkers:'block'});
  page.setDefaultTimeout(6000);
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.url() === gateway) {
      const headers = {'access-control-allow-origin': homepage, 'access-control-allow-headers': 'Content-Type', 'access-control-allow-methods':'POST, OPTIONS'};
      if (req.method() === 'OPTIONS') return route.fulfill({status:204, headers});
      assert.equal(req.method(), 'POST');
      assert.equal(req.headers()['cookie'], undefined);
      assert.equal(req.headers()['referer'], undefined);
      requests.push(req.postDataJSON());
      return route.fulfill({status, headers, body: ''});
    }
    assert.equal(url.origin, homepage);
    const file = resolve(root, '.'+url.pathname);
    assert.ok(file.startsWith(root+sep));
    return route.fulfill({path:file});
  });
  const open = async (hash = '') => {
    await page.goto('about:blank');
    await page.goto(homepage+'/waitlist.html'+hash);
    await page.evaluate(()=>document.fonts.ready);
  };
  const shot = async (label,width,height) => {
    await page.setViewportSize({width,height});
    await page.screenshot({path:'test-results/'+label+'.png',fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),label);
  };
  await open();
  if (fallback) {
    await page.getByRole('link',{name:'Open signup email'}).waitFor();
    assert.equal(await page.locator('form').count(),0);
    await open('#withdraw=invalid');
    await page.getByText('Check your link').waitFor();
    assert.equal(requests.length,0);
    console.log('Mailbox fallback passed');
  } else {
    const submit = page.locator('#kit-form button');
    const checkbox = page.getByRole('checkbox');
    await submit.waitFor();
    await shot('waitlist-desktop',1440,960);
    await shot('waitlist-tablet',960,900);
    await shot('waitlist-mobile',390,844);
    await shot('waitlist-small',320,680);
    await page.evaluate(axe.source);
    const issues = await page.evaluate(async () => (await window.axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>[n.target,n.failureSummary])]));
    assert.deepEqual(issues,[]);
    await submit.click();
    assert.equal(requests.length,0);
    assert.equal(await checkbox.isChecked(),false);
    await page.getByLabel('First name').fill('Ari');
    await page.getByLabel('Work email').fill('ari@example.org');
    await page.getByLabel('Organisation').fill('Blue Sea');
    await page.getByLabel('Team type').selectOption('SOC');
    status = 503;
    await submit.click();
    await page.getByText(/We couldn’t confirm/).waitFor();
    assert.equal(requests[0].updates,false);
    assert.equal(await page.getByLabel('First name').inputValue(),'Ari');
    status=429;
    await submit.click();
    await page.getByText(/Too many/).waitFor();
    status=202;
    await checkbox.check();
    await submit.click();
    await page.getByText('Check your inbox').waitFor();
    assert.deepEqual(requests.at(-1),{type:'Signup',first_name:'Ari',last_name:'',company:'Blue Sea',segment:'SOC',email:'ari@example.org',updates:true,website:'',policy:'shift-kit-v1',offer:'ShiftKit'});
    const token='example.token.for-tests-only';
    for (const type of ['Confirm','Withdraw']) {
      const before = requests.length;
      await open('#'+type.toLowerCase()+'='+token);
      assert.equal(page.url(),homepage+'/waitlist.html');
      assert.equal(requests.length,before);
      await page.locator('#kit-action button').click();
      await page.getByText(type==='Confirm'?'You’re on the list':'Request processed').waitFor();
      assert.deepEqual(requests.at(-1),{type,token});
    }
    await open('#confirm=invalid');
    await page.getByText('Check your link').waitFor();
    assert.equal(requests.length,5);
    for (const query of [
      '?utm_source=unknown&utm_campaign=handover-check',
      '?utm_source=event&utm_source=partner&utm_campaign=client-onboarding',
      '?utm_source=event&utm_campaign=personal',
      '?utm_source=event&utm_campaign=handover-check&utm_campaign=client-onboarding',
    ]) {
      await open(query);
      await submit.waitFor();
      assert.ok(await page.locator('#share-promotion').isHidden());
    }
    for (const consent of [false, true]) {
      await open('?utm_source=partner&utm_campaign=client-onboarding&click_id=discard');
      const share = page.locator('input[name=share_source]');
      await share.waitFor();
      assert.equal(await share.isChecked(),false);
      assert.equal(await page.locator('input[name=updates]').isChecked(),false);
      if (consent) await share.check();
      await page.getByLabel('First name').fill('Ari');
      await page.getByLabel('Work email').fill('ari@example.org');
      await page.getByLabel('Organisation').fill('Blue Sea');
      await page.getByLabel('Team type').selectOption('SOC');
      await shot('promotion-choice',360,720);
      await submit.click();
      await page.getByText('Check your inbox').waitFor();
      assert.deepEqual(requests.at(-1).attribution, consent ? {
        source: 'partner', campaign: 'client-onboarding',
      } : undefined);
      assert.equal(requests.at(-1).updates,false);
      assert.ok(!JSON.stringify(requests.at(-1)).includes('discard'));
    }
    console.log('Waitlist layouts, accessibility, choices, retry, confirmation and withdrawal passed');
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close()}
