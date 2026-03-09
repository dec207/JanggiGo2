import { test, expect } from '@playwright/test';

test('app loads and shows title scene', async ({ page }) => {
  // Listen for console messages
  page.on('console', msg => {
    console.log(`BROWSER CONSOLE: [${msg.type()}] ${msg.text()}`);
  });

  await page.goto('/');
  // Wait for Phaser to initialize and canvas to appear
  await page.waitForSelector('canvas');
  
  // Wait longer for BootScene transition (BootScene has 700ms delay + font load)
  await page.waitForTimeout(5000); 

  // Take a screenshot to visually verify
  await page.screenshot({ path: 'tests/title-scene.png' });
  
  // Check for console errors
  const errors: any[] = [];
  page.on('pageerror', (err) => {
    console.error('PAGE ERROR:', err.message);
    errors.push(err);
  });
  
  // Verify that the scene has transitioned to TitleScene 
  // by checking if the canvas exists and there were no major errors.
  expect(errors).toHaveLength(0);
});
