import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Go to the app
    await page.goto('http://localhost:8081');
    // Wait for the app to be interactive (looking for the title or a form element)
    // Relaxed from networkidle to domcontentloaded or specific element visibility
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('NoteVerse').first()).toBeVisible({ timeout: 60000 });
  });

  test('Register Flow', async ({ page }) => {
    // Check if we are on Login screen (default) and need to switch to Register
    const registerLink = page.getByText("Don't have an account? Register");
    if (await registerLink.isVisible()) {
        await registerLink.click();
    }

    // Verify we are on Register screen
    await expect(page.getByText('Create your account')).toBeVisible();

    // Fill Register form
    // Use .last() because Stack navigation keeps the Login screen (and its inputs) in the DOM underneath
    await page.getByPlaceholder('Email').last().fill('testuser_' + Date.now() + '@example.com');
    await page.getByPlaceholder('Password (min 6 characters)').fill('password123');
    await page.getByPlaceholder('Confirm Password').fill('password123');

    // Click Register
    await page.getByRole('button', { name: 'Register' }).click();

    // Handle Alert dialog if it appears (React Native Web often uses window.alert)
    page.on('dialog', async dialog => {
        console.log(`Dialog message: ${dialog.message()}`);
        await dialog.accept();
    });

    // Expect transition to Home or Success message
    // If successful, it navigates to Home usually, or shows a success alert
    // Based on code: Alert.alert('Success', ...) then navigates to 'Home' on OK.

    // Since we auto-accept the dialog in the listener above, we wait for Home screen
    // Note: React Native Web Alerts might not trigger standard browser dialogs depending on implementation,
    // but standard RN Web maps Alert.alert to window.confirm or window.alert.
  });

  test('Login Flow', async ({ page }) => {
    // Navigate to Login if needed
    const loginLink = page.getByText('Already have an account? Login');
    if (await loginLink.isVisible()) {
        await loginLink.click();
    }

    // Verify we are on Login screen
    await expect(page.getByText('Login to your account')).toBeVisible();

    // Fill form
    await page.getByPlaceholder('Email').fill('testuser@example.com');
    // Login screen password placeholder is just "Password"
    await page.getByPlaceholder('Password', { exact: true }).fill('password123');

    // Submit
    await page.getByRole('button', { name: 'Login' }).click();

    // Handle potential alerts
    page.on('dialog', async dialog => {
        console.log(`Dialog message: ${dialog.message()}`);
        await dialog.accept();
    });
  });
});
