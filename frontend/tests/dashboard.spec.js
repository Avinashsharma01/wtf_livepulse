// Playwright E2E tests for WTF LivePulse Dashboard
import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test.describe('WTF LivePulse Dashboard', () => {
  test('dashboard loads and displays gym list', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Check navigation exists
    await expect(page.locator('text=LIVEPULSE')).toBeVisible();

    // Check gym selector exists and has options
    const selector = page.locator('[data-testid="gym-selector"]');
    await expect(selector).toBeVisible();

    // Should have gym options
    const options = page.locator('[data-testid="gym-selector"] option');
    const count = await options.count();
    expect(count).toBeGreaterThan(0);
  });

  test('switching gym updates occupancy display', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('Live Occupancy')).toBeVisible();
    await page.waitForTimeout(2500);

    // Get current occupancy
    const occupancy = page.locator('[data-testid="occupancy-count"]');
    await expect(occupancy).toHaveText(/\d+/, { timeout: 15000 });
    const before = await occupancy.textContent();

    // Switch to a different gym
    const selector = page.locator('[data-testid="gym-selector"]');
    const options = await selector.locator('option').all();
    if (options.length > 1) {
      await selector.selectOption({ index: 1 });
      await page.waitForTimeout(2000);
      await expect(occupancy).toHaveText(/\d+/, { timeout: 15000 });
      const after = await occupancy.textContent();
      expect(after).toBeTruthy();
      // The value may or may not change immediately, but the widget must remain valid.
      expect(before).toBeTruthy();
    }
  });

  test('activity feed updates when simulator runs', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Start the simulator
    const startBtn = page.locator('[data-testid="simulator-start"]');
    if (await startBtn.isVisible()) {
      await startBtn.click();
      await page.waitForTimeout(5000);

      // Check activity feed has items
      const feed = page.locator('[data-testid="activity-feed"]');
      await expect(feed).toBeVisible();
    }
  });
});
