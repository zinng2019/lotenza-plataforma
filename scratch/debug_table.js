import puppeteer from 'puppeteer';

(async () => {
  console.log("Launching browser for debugging production Lotes page...");
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });

  page.on('console', msg => {
    console.log(`PAGE LOG: [${msg.type()}] ${msg.text()}`);
  });

  page.on('pageerror', err => {
    console.error(`PAGE ERROR: ${err.message}`);
  });

  try {
    console.log("Navigating to production site https://lotenza.web.app/ ...");
    await page.goto('https://lotenza.web.app/', { waitUntil: 'networkidle2' });
    
    // Log in
    console.log("Logging in...");
    await page.type('input[placeholder="Seu usuário"]', 'publizinng@gmail.com');
    await page.type('input[placeholder="••••••••"]', 'Zinng26teste');
    await page.click('button[type="submit"]');
    
    console.log("Waiting for main content to load...");
    await page.waitForSelector('aside', { timeout: 10000 });
    console.log("Logged in successfully. Sidebar found.");

    // Wait another 3 seconds for data synchronization
    await new Promise(r => setTimeout(r, 3000));
    
    // Click on the Lotes tab in sidebar (the second icon, which is title "Lotes")
    console.log("Clicking Lotes tab in sidebar...");
    const buttons = await page.$$('aside button');
    console.log(`Found ${buttons.length} sidebar buttons.`);
    
    if (buttons.length >= 2) {
      await buttons[1].click();
      console.log("Clicked Lotes sidebar button. Waiting 3 seconds for transition...");
      await new Promise(r => setTimeout(r, 3000));
    }
    
    // Dump table HTML headers and classes
    const tableInfo = await page.evaluate(() => {
      const table = document.querySelector('table');
      if (!table) return "Table not found";
      
      const headers = Array.from(table.querySelectorAll('thead th')).map(th => ({
        text: th.innerText.trim(),
        className: th.className
      }));
      
      const rows = Array.from(table.querySelectorAll('tbody tr')).map(tr => {
        return Array.from(tr.querySelectorAll('td')).map(td => td.innerText.trim());
      });
      
      return {
        headers,
        rows
      };
    });
    
    console.log("Table info:", JSON.stringify(tableInfo, null, 2));

    // Save screenshot of the Lotes page
    await page.screenshot({ path: 'screenshot_lotes.png' });
    console.log("Screenshot saved to screenshot_lotes.png");

  } catch (e) {
    console.error("Failed during debug:", e.message);
  }

  await browser.close();
})();
