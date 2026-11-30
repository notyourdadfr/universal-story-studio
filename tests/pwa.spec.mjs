import {test,expect} from '@playwright/test';
test('offline reload opens the built-in episode',async({page,context})=>{
 await page.goto('http://127.0.0.1:8080');await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true);
 await page.reload();await page.locator('#sample').click();await expect(page.locator('#status')).toContainText('Demo dimuat');
});
