import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined });
try {
  const page = await browser.newPage({ offline: true, locale: 'zh-CN' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(30000);
  const file = pathToFileURL('dist-single/DevToolbox.html').href;
  await page.goto(file + '#/tools/json-toolkit');
  const input = page.getByRole('textbox', { name: '输入内容', exact: true });
  const left = page.getByRole('textbox', { name: '原始文本', exact: true });
  const right = page.getByRole('textbox', { name: '修改后文本', exact: true });
  const send = page.getByRole('combobox', { name: '发送到…' });
  const format = page.getByRole('button', { name: '格式化', exact: true });
  const payload = { privateMarker: Array.from({ length: 1500 }, (_, i) => String(i).padStart(48, '0')) };
  await input.fill(JSON.stringify(payload));
  await format.click();
  await send.selectOption({ label: '文本对比 · 左侧' });
  await page.getByRole('button', { name: '撤销导入' }).waitFor();
  const formatted = await left.inputValue();
  assert.ok(formatted.includes('\n'));
  assert.deepEqual(JSON.parse(formatted), payload);
  assert.ok(!page.url().includes('privateMarker'));
  assert.ok(!JSON.stringify(await page.evaluate(() => history.state)).includes('privateMarker'));
  await right.fill(formatted);
  await page.getByText('按当前规则，两侧内容一致').waitFor();
  const next = page.getByRole('button', { name: '下一页', exact: true });
  await next.click();
  await page.getByRole('button', { name: '上一页', exact: true }).click();
  await left.fill('keep');
  await right.fill('old');
  await page.goBack();
  await input.fill('{"answer":42}');
  await format.click();
  await send.selectOption({ label: '文本对比 · 右侧' });
  await page.getByRole('button', { name: '撤销导入' }).waitFor();
  assert.equal(await left.inputValue(), 'keep');
  assert.deepEqual(JSON.parse(await right.inputValue()), { answer: 42 });
  await page.getByRole('button', { name: '撤销导入' }).click();
  assert.equal(await right.inputValue(), 'old');
  await page.goBack();
  const raw = '{"before":true}';
  await input.fill(raw);
  await format.click();
  await page.getByRole('button', { name: '对比原文', exact: true }).click();
  const undo = page.getByRole('button', { name: '撤销导入' });
  await undo.waitFor();
  assert.equal(await left.inputValue(), raw);
  assert.ok((await right.inputValue()).includes('\n'));
  assert.deepEqual(JSON.parse(await right.inputValue()), JSON.parse(raw));
  await undo.click();
  assert.equal(await left.inputValue(), 'keep');
  assert.equal(await right.inputValue(), 'old');
  // Cross the persistent draft limit, then navigate away and replace just one side.
  await page.goBack();
  const big = JSON.stringify({ records: Array.from({ length: 14000 }, (_, i) => 'entry-' + i) });
  await input.fill(big);
  await format.click();
  await send.selectOption({ label: '文本对比 · 原文与结果' });
  await undo.waitFor();
  assert.equal(await left.inputValue(), big);
  const largeResult = await right.inputValue();
  assert.ok(largeResult.length > 200000);
  await next.waitFor();
  await page.goBack();
  await input.fill(raw);
  await format.click();
  await send.selectOption({ label: '文本对比 · 左侧' });
  await undo.waitFor();
  assert.equal(await right.inputValue(), largeResult);
  // Native file controls and English labels stress the smallest supported layout.
  const narrow = await browser.newPage({ offline: true, locale: 'en-US', viewport: { width: 320, height: 844 } });
  narrow.on('pageerror', error => errors.push(error.message));
  for (const [route, selector] of [
    ['webmaster-toolkit', 'textarea'],
    ['webmaster-toolkit?mode=robots', 'textarea'],
    ['webmaster-toolkit?mode=badge', 'input'],
    ['qr-toolkit?mode=batch', 'input[accept=".csv,.txt"]'],
    ['stamp-generator?mode=custom', 'input[type=file]'],
    ['json-toolkit', 'textarea'],
    ['dev-reference?mode=linux-commands', 'li code'],
  ]) {
    await narrow.goto(file + '#/tools/' + route);
    await narrow.locator('main ' + selector + ':visible').first().waitFor();
    await narrow.evaluate(() => document.fonts.ready);
    assert.equal(await narrow.evaluate(() => document.documentElement.scrollWidth), 320, route);
  }
  await narrow.getByRole('button', { name: 'Next', exact: true }).click();
  assert.equal(await narrow.getByRole('combobox', { name: 'Page', exact: true }).inputValue(), '1');
  assert.deepEqual(errors, []);
  console.log('Offline JSON formatting, transfer, diff pagination and undo passed');
} finally {
  await browser.close();
}
