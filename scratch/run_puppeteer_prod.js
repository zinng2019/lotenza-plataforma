import puppeteer from 'puppeteer';

(async () => {
  console.log("Launching browser for production test...");
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });

  try {
    console.log("Navigating to production site https://lotenza.web.app/ ...");
    await page.goto('https://lotenza.web.app/', { waitUntil: 'networkidle2', timeout: 15000 });
    
    const onLogin = await page.evaluate(() => {
      return document.querySelector('input[placeholder="Seu usuário"]') !== null;
    });

    if (onLogin) {
      console.log("On login page. Logging in on production...");
      await page.type('input[placeholder="Seu usuário"]', 'publizinng@gmail.com');
      await page.type('input[placeholder="••••••••"]', 'Zinng26teste');
      await page.click('button[type="submit"]');
      
      console.log("Waiting 5 seconds for UI response...");
      await new Promise(r => setTimeout(r, 5000));
    }
  } catch (e) {
    console.error("Failed during automation:", e.message);
  }

  // Save screenshot
  try {
    await page.screenshot({ path: 'screenshot_prod.png' });
    console.log("Screenshot saved to screenshot_prod.png");
  } catch (e) {
    console.error("Failed to take screenshot:", e.message);
  }

  await browser.close();
})();
