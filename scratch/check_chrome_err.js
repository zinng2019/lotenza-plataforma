import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  
  const result = await page.evaluate(() => {
    try {
      return "525".toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    } catch(e) {
      return e.message;
    }
  });
  console.log("RESULT IN CHROME:", result);

  await browser.close();
})();
