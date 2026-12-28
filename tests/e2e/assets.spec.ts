import { expect, test } from './play';

test('@cloud cache the illustrated scenes and story separately while checking for game updates', async ({ page, request }) => {
  const home = await page.goto('/');
  expect(home?.ok()).toBe(true);
  expect(home?.headers()['cache-control'] ?? '').not.toContain('immutable');
  await expect(page.getByRole('button', { name: /^Play together/ })).toBeVisible();
  const files = await page.locator('link[rel=modulepreload], link[rel=stylesheet], script[src]').evaluateAll(tags =>
    tags.map(tag => tag.getAttribute('href') ?? tag.getAttribute('src')!).filter(url => url.startsWith('/assets/')));
  for (const group of ['scenes', 'story', 'three', 'rules']) expect(files.some(file => file.startsWith('/assets/' + group + '-')), group).toBe(true);
  for (const file of files) {
    const response = await request.get(file);
    expect(response.ok(), file).toBe(true);
    expect(response.headers()['cache-control'], file).toContain('immutable');
  }
  const licenses = await request.get('/licenses.txt');
  expect(licenses.ok()).toBe(true);
  expect(licenses.headers()['cache-control'] ?? '').not.toContain('immutable');
});
