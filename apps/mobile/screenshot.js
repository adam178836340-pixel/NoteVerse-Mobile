const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();

  // 设置手机尺寸视口
  await page.setViewport({
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
  });

  // 访问本地服务器
  await page.goto('http://localhost:19006', {
    waitUntil: 'networkidle2',
    timeout: 60000
  });

  // 等待页面完全加载
  await new Promise(resolve => setTimeout(resolve, 3000));

  // 截图保存到项目根目录
  const screenshotPath = path.join(__dirname, '../../screenshot_home.png');
  await page.screenshot({
    path: screenshotPath,
    fullPage: false
  });

  console.log(`Screenshot saved to: ${screenshotPath}`);

  await browser.close();
})();
