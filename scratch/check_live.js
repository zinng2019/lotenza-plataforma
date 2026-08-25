import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
  page.on('pageerror', err => console.log('BROWSER PAGEERROR:', err.message));
  page.on('response', response => {
    if (response.status() === 404) {
      console.log('404 NOT FOUND:', response.url());
    }
  });

  try {
    await page.goto('https://lotenza.web.app/', { waitUntil: 'networkidle2', timeout: 15000 });
    await new Promise(r => setTimeout(r, 2000));
  } catch(e) {
    console.error('PUPPETEER ERROR:', e.message);
  }
  await browser.close();
})();
