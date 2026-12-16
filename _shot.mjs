import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({
  executablePath: 'C://Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
await page.evaluate(() => sessionStorage.setItem('yunest_auth', 'true'));
await page.goto('http://localhost:5173/#/admin/settings', { waitUntil: 'networkidle0' });
await page.screenshot({ path: 'verify_admin.png' });
await browser.close();
console.log('screenshot saved');
