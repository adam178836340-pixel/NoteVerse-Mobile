import { test, expect } from '@playwright/test';

test.describe('Graph UX', () => {
  test.beforeEach(async ({ page }) => {
    // 1. Launch App
    await page.goto('http://localhost:8081');
    await page.waitForLoadState('domcontentloaded');

    // 2. Handle Login if needed
    // Check if we are at Login screen
    const loginHeader = page.getByText('Login to your account');
    if (await loginHeader.isVisible()) {
      console.log('Login screen detected. Logging in...');
      await page.getByPlaceholder('Email').fill('ux_tester@example.com');
      await page.getByPlaceholder('Password', { exact: true }).fill('password123');
      await page.getByRole('button', { name: 'Login' }).click();
    }

    // Check if we are at Register screen
    const registerHeader = page.getByText('Create your account');
    if (await registerHeader.isVisible()) {
        console.log('Register screen detected. Switching to Login...');
        const loginLink = page.getByText('Already have an account? Login');
        if (await loginLink.isVisible()) {
            await loginLink.click();
            await page.getByPlaceholder('Email').fill('ux_tester@example.com');
            await page.getByPlaceholder('Password', { exact: true }).fill('password123');
            await page.getByRole('button', { name: 'Login' }).click();
        }
    }

    // Handle initial alerts (e.g. "Welcome", "Success")
    page.on('dialog', async dialog => {
        console.log(`Dialog message: ${dialog.message()}`);
        await dialog.accept();
    });

    // Wait for Home or Main interface
    // NoteListScreen has "📝 NoteVerse"
    // Using a regex or partial text to be safe
    await expect(page.getByText('NoteVerse')).toBeVisible({ timeout: 30000 });
    console.log('Logged in and on Home screen.');
  });

  test('Graph Interaction', async ({ page }) => {
    console.log('Navigating to Graph...');

    // 3. Navigate to Graph Tab
    // The App.tsx defines the title as '知识图谱' and tabBarAccessibilityLabel as '知识图谱'
    // We try to find the tab bar item by its accessibility label (aria-label).
    const graphTab = page.getByLabel('知识图谱');

    if (await graphTab.isVisible()) {
        await graphTab.click();
    } else {
        console.log('Label "知识图谱" not found. Trying text...');
        const graphTabText = page.getByText('知识图谱');
        if (await graphTabText.isVisible()) {
             await graphTabText.click();
        } else {
            console.log('Text "知识图谱" not found. Trying generic tab index...');
            // Fallback to clicking the 2nd link (index 1)
            const tabs = page.getByRole('link');
            if (await tabs.count() >= 3) {
                await tabs.nth(1).click();
            } else {
                 console.error('Could not find Graph tab');
                 return;
            }
        }
    }

    // 4. Check contents and UX
    // Wait for Graph screen to load (it is lazy loaded)
    await page.waitForTimeout(3000);

    // Check if empty state
    if (await page.getByText('暂无笔记').isVisible()) {
        console.log('Graph is empty.');
    } else {
        console.log('Graph has content.');
    }

    // 5. Simulate Dragging Nodes (if any)
    const circles = page.locator('circle');
    const circleCount = await circles.count();
    console.log(`Found ${circleCount} nodes`);

    if (circleCount > 0) {
        const node = circles.first();
        const box = await node.boundingBox();
        if (box) {
            console.log('Dragging node from', box.x, box.y);
            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
            await page.mouse.down();
            await page.mouse.move(box.x + 100, box.y + 100, { steps: 10 }); // Add steps for smoother drag simulation
            await page.mouse.up();
            console.log('Node dragged.');
        }
    }

    // 6. Click Auto-Link
    const autoLinkBtn = page.getByText('Auto-Link AI Analysis');
    // It might be disabled or loading
    if (await autoLinkBtn.isVisible()) {
        console.log('Clicking Auto-Link...');
        await autoLinkBtn.click();
        // Wait for potential alert or result
        await page.waitForTimeout(2000);
    } else {
        console.log('Auto-Link button not visible (possibly empty graph)');
    }
  });
});
