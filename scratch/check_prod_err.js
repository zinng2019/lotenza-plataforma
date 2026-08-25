import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  
  page.on('console', msg => {
    if (msg.type() === 'error') console.log('BROWSER ERROR CONSOLE:', msg.text());
  });
  page.on('pageerror', err => console.log('BROWSER PAGEERROR:', err.message));

  try {
    await page.goto('http://localhost:3005/', { waitUntil: 'networkidle2', timeout: 15000 });
    await new Promise(r => setTimeout(r, 2000));
  } catch(e) {
    console.error('PUPPETEER ERROR:', e.message);
  }
  await browser.close();
})();
