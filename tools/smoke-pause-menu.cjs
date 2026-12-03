'use strict';
const { _electron: electron } = require('./qa/node_modules/playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { buildPackage, createServer } = require('../GamemodeTest/resource-server/server.cjs');

async function main() {
  const root = path.resolve(__dirname, '..');
  const tempRoot = path.join(process.env.LOCALAPPDATA, 'Temp/opencode');
  await fs.mkdir(tempRoot, { recursive: true });
  const temp = await fs.mkdtemp(path.join(tempRoot, 'sampcef-pause-'));
  const bundle = await buildPackage(path.join(root, 'GamemodeTest/cef'));
  assert.ok(bundle.manifest.resources.pausa);
  const server = createServer(bundle);
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  let app;
  try {
    const main = path.join(temp, 'main.cjs');
    await fs.writeFile(main, `const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(path.join(temp, 'user-data'))});app.whenReady().then(()=>{const w=new BrowserWindow({width:1440,height:940,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});w.loadURL('about:blank');});app.on('window-all-closed',()=>app.quit());`);
    const env = { ...process.env, NODE_ENV: 'test' }; delete env.ELECTRON_RUN_AS_NODE;
    app = await electron.launch({ executablePath: path.join(root, 'PC/Windows/launcher/node_modules/electron/dist/electron.exe'), args: [main], env });
    const page = await app.firstWindow();
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      if (window !== window.top) return;
      const callbacks = new Map();
      window.__events = [];
      window.cef = {
        on(name, callback) { callbacks.set(name, callback); },
        emit(name, ...args) { window.__events.push({ name, args }); },
        set_focus(focused) { window.__focused = focused; }
      };
      window.__server = (name, ...args) => callbacks.get(name)?.(...args);
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/assets/shell/index.html`);
    await page.waitForFunction(() => window.__events.some(event => event.name === 'sampcef:capabilities' && event.args[0] === 'pause-v1'));
    const data = { name: 'Jogador_SampCef', id: 7, afk: 1, afkSeconds: 73, sessionSeconds: 4329, ping: 24, online: 18 };
    const show = payload => page.evaluate(value => window.__server('sampcef:show', 'pausa', 1, JSON.stringify(value)), payload);
    await show(data);
    const frame = page.frameLocator('#resource');
    await frame.locator('#resume:not([disabled])').waitFor();
    assert.equal(await frame.locator('#player-name').textContent(), data.name);
    assert.equal(await frame.locator('#afk-status').textContent(), 'Modo AFK ativo');
    assert.match(await frame.locator('#afk-duration').textContent(), /^01:1\d$/);
    assert.match(await frame.locator('#summary-duration').textContent(), /^01:12:\d\d$/);
    await page.waitForFunction(() => window.__events.some(event => event.name === 'sampcef:ui' && JSON.parse(event.args[1]).action === 'heartbeat'), null, { timeout: 6500 });
    await frame.locator('#tab-controls').click();
    assert.equal(await frame.locator('#panel-controls').isVisible(), true);
    await frame.locator('#tab-controls').press('ArrowDown');
    assert.equal(await frame.locator('#tab-session').getAttribute('aria-selected'), 'true');
    await frame.locator('#tab-pause').click();
    await fs.mkdir(path.join(root, '.impeccable/review'), { recursive: true });
    await page.screenshot({ path: path.join(root, '.impeccable/review/pause-desktop.png') });
    await frame.locator('#resume').click();
    await page.waitForFunction(() => window.__events.some(event => event.name === 'sampcef:ui' && JSON.parse(event.args[1]).action === 'resume'));
    assert.equal(await page.locator('#resource').isVisible(), true, 'Resume cannot hide the UI before server acknowledgement');
    await page.evaluate(() => window.__server('sampcef:pause:state', 0));
    await page.locator('#resource').waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => window.__focused), false);
    await show(data); await frame.locator('#resume:not([disabled])').waitFor();
    await frame.locator('#resume').press('Escape');
    await page.waitForFunction(() => window.__events.some(event => event.name === 'sampcef:close'));
    assert.equal(await page.locator('#resource').isVisible(), true, 'Esc must wait for server AFK release');
    await page.evaluate(() => window.__server('sampcef:pause:state', 0));
    await page.locator('#resource').waitFor({ state: 'hidden' });
    await page.setViewportSize({ width: 390, height: 844 });
    await show({ ...data, name: 'Um_Nome_Bem_Comprido_1234' });
    await frame.locator('#resume:not([disabled])').waitFor();
    assert.equal(await frame.locator('html').evaluate(element => element.scrollWidth <= innerWidth), true, 'Mobile overflow');
    await page.screenshot({ path: path.join(root, '.impeccable/review/pause-mobile.png'), fullPage: true });
    await frame.locator('#tab-session').click();
    assert.equal(await frame.locator('#panel-session').isVisible(), true);
    await page.evaluate(() => window.__server('sampcef:hide'));
    await page.evaluate(() => window.__server('sampcef:show', 'welcome', 1, '{}'));
    await frame.locator('#close').waitFor();
    await frame.locator('#close').press('Escape');
    await page.locator('#resource').waitFor({ state: 'hidden' });
    assert.deepEqual(errors, []);
    console.log('Menu pausa: dados, timer, heartbeat, navegacao/teclado, resume e Esc aguardando servidor, foco, mobile e fechamento legado: OK. Nenhum GTA ou registro foi alterado.');
  } finally {
    if (app) await app.close();
    await new Promise(resolve => server.close(resolve));
    await fs.rm(temp, { recursive: true, force: true });
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
