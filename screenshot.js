const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ 
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 }); // iPhone 14 尺寸
  
  try {
    console.log('正在访问 http://localhost:19006 ...');
    await page.goto('http://localhost:19006', { 
      waitUntil: 'networkidle2',
      timeout: 60000 
    });
    
    // 等待页面加载
    await page.waitForTimeout(5000);
    
    // 截图1: 首页
    await page.screenshot({ path: '/Users/achu/.openclaw/workspace/NoteVerse/screenshot_1_home.png' });
    console.log('截图1: 首页 ✅');
    
  } catch (e) {
    console.log('错误:', e.message);
    await page.screenshot({ path: '/Users/achu/.openclaw/workspace/NoteVerse/screenshot_error.png' });
  }
  
  await browser.close();
  console.log('截图完成！');
})();
