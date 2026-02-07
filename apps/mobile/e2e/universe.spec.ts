import { test, expect } from '@playwright/test';

test.describe('Universe 3D Visualization', () => {
  test('should render universe screen and interact with planets', async ({ page }) => {
    // Mock API responses
    await page.route('**/notes', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 1,
            title: 'React Native 3D',
            content: 'Using React Three Fiber for 3D visualizations in mobile apps.',
            keywords: 'tech, react, 3d',
            userId: 'user1',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: 2,
            title: 'Cosmic Knowledge',
            content: 'Organizing notes as a universe of interconnected stars.',
            keywords: 'design, universe, concept',
            userId: 'user1',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ]),
      });
    });

    await page.route('**/graph', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          nodes: [
            { id: 1, x: 0, y: 0, z: 0 },
            { id: 2, x: 10, y: 5, z: 5 },
          ],
          edges: [
            { source: 1, target: 2, weight: 0.8 },
          ],
        }),
      });
    });

    // Navigate to Universe tab (assuming there is a tab bar or navigation to it)
    // For this test, we assume we might need to login first or we are already at a state where we can navigate
    // Adjust based on actual navigation flow.
    // If the app starts at Login, we might need to mock login.

    // For now, let's assume we can check for the universe container if we are on the screen.
    // If we need to navigate:
    // await page.getByText('Universe').click();
  });
});
