import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  try {
    await page.goto('http://localhost:3001/', { waitUntil: 'networkidle2', timeout: 15000 });

    const onLogin = await page.evaluate(() => !!document.querySelector('input[placeholder="Seu usuário"]'));
    if (onLogin) {
      await page.type('input[placeholder="Seu usuário"]', 'publizinng@gmail.com');
      await page.type('input[placeholder="••••••••"]', 'Zinng26teste');
      await page.click('button[type="submit"]');
      await new Promise(r => setTimeout(r, 6000));
    }

    // Navigate to list-lotes via 'map' sidebar icon
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === 'map');
      if (btn) btn.click();
    });
    await new Promise(r => setTimeout(r, 1500));

    // Take screenshot of the default "Empreendimentos Analisados" tab
    await page.screenshot({ path: 'scratch/ss_analisados.png' });
    console.log('Saved ss_analisados.png');

    // Scroll to table area
    await page.evaluate(() => window.scrollBy(0, 200));
    await new Promise(r => setTimeout(r, 300));
    await page.screenshot({ path: 'scratch/ss_analisados_table.png' });
    console.log('Saved ss_analisados_table.png');

  } catch(e) {
    console.error(e.message);
    await page.screenshot({ path: 'scratch/ss_err.png' });
  }
  await browser.close();
})();
