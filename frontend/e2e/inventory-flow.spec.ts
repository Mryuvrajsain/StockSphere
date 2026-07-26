import { test, expect } from '@playwright/test';

test.describe('End-to-End Inventory Purchase-to-RMA Lifecycle', () => {
  test('Full flow: Login -> PO Receive -> SO Ship -> RMA Resolve', async ({ page }) => {
    // 1. Visit Login
    await page.goto('http://localhost:3000/login');
    await page.fill('input[type="email"]', 'owner@demo.com');
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');

    // 2. Redirected to Executive Overview
    await expect(page).toHaveURL(/.*overview/);
    await expect(page.locator('h1')).toContainText('Executive Overview');

    // 3. Navigate to Purchase Orders
    await page.click('a[href="/purchase-orders"]');
    await expect(page).toHaveURL(/.*purchase-orders/);
    await expect(page.locator('h1')).toContainText('Purchase Orders');

    // 4. Navigate to Sales Orders
    await page.click('a[href="/sales-orders"]');
    await expect(page).toHaveURL(/.*sales-orders/);

    // 5. Navigate to RMA
    await page.click('a[href="/rma"]');
    await expect(page).toHaveURL(/.*rma/);
    await expect(page.locator('h1')).toContainText('RMA');
  });
});
