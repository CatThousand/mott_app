import { expect, test } from '@playwright/test';

test('asks for a level on first launch and keeps it', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Quel est votre niveau ?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continuer' })).toBeDisabled();

  await page.getByRole('radio', { name: /Intermédiaire/ }).click();
  await page.getByRole('button', { name: 'Continuer' }).click();

  await expect(page.locator('.read-gloss').first()).toHaveText(/^\((n\.|v\.|adj\.)\)\s+\S/);
  await expect(page.locator('.read-latin')).toHaveCount(0);
  await expect.poll(async () => page.evaluate(() => localStorage.getItem('mott.level'))).toBe('intermediate');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Quel est votre niveau ?' })).toHaveCount(0);
  await expect(page.locator('body')).toContainText('mott');
});

test('visits the app root url', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mott.level', 'beginner');
  });
  await page.goto('/');
  await expect(page.locator('body')).toContainText('mott');
  await expect(page.locator('.read-gloss').first()).toHaveText(/^\((n\.|v\.|adj\.)\)\s+\S/);
});
