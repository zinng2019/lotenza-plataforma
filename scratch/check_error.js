import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  
  page.on('console', msg => {
    if (msg.type() === 'error') console.log('BROWSER ERROR CONSOLE:', msg.text());
  });
  page.on('pageerror', err => console.log('BROWSER PAGEERROR:', err.message));

  try {
    await page.goto('http://localhost:3000/', { waitUntil: 'networkidle2', timeout: 15000 });
    
    // Check if on login page
    const onLogin = await page.evaluate(() => !!document.querySelector('input[placeholder="Seu usuário"]'));
    if (onLogin) {
      await page.type('input[placeholder="Seu usuário"]', 'publizinng@gmail.com');
      await page.type('input[placeholder="••••••••"]', 'Zinng26teste');
      await page.click('button[type="submit"]');
      await new Promise(r => setTimeout(r, 5000));
    }
    
    // Go to Financeiro dashboard by clicking the "account_balance_wallet" icon or similar
    await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const finBtn = btns.find(b => b.textContent && b.textContent.includes('account_balance_wallet'));
        if (finBtn) finBtn.click();
    });
    
    await new Promise(r => setTimeout(r, 2000));
    await page.screenshot({ path: 'scratch/financeiro_test.png' });
    console.log('Test complete, screenshot saved.');
    
  } catch(e) {
    console.error('PUPPETEER ERROR:', e.message);
  }
  await browser.close();
})();
