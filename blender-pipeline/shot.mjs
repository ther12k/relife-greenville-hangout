// Local, offline preview verification. Run `node shot.mjs` with Playwright installed.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('.', import.meta.url));
const quick = process.argv.includes('--quick');
const riding = process.argv.includes('--ride');
const v2 = process.argv.includes('--v2');
const mime = {
  '.js': 'text/javascript', '.html': 'text/html', '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json',
};
// Serve only preview resources, never the workspace or browser debugging ports.
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  const allowed = /^\/(track\.json|hangout-astra\/lib\/three\.(core|module)\.min\.js|blender-pipeline\/(preview\.html|(ride|controls|GLTFLoader|BufferGeometryUtils)\.js|[a-z]+\.glb|textures\/[\w-]+\.(jpg|png)))$/;
  const estate = /^\/(track-v2\.json|blender-pipeline\/(preview-v2\.html|(preview|layout|estate|surfaces)-v2\.js|v2\/[a-z_]+\.glb))$/;
  if (!allowed.test(pathname) && !estate.test(pathname)) return res.writeHead(404).end();
  try {
    const bytes = await readFile(join(dir, '..', pathname));
    res.writeHead(200, { 'Content-Type': mime[extname(pathname)] }).end(bytes);
  } catch (error) {
    if (error.code === 'ENOENT' && pathname === '/blender-pipeline/bicycle.glb') return res.writeHead(204).end();
    res.writeHead(404).end();
  }
});

async function inspectPixels(page, png) {
  // Sample the canvas itself for ride captures so the HUD can't hide a blank frame.
  return page.evaluate(async src => {
    const img = src ? new Image() : document.querySelector('canvas');
    if (src) {
      img.src = src;
      await img.decode();
    }
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 90;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, 160, 90);
    const rgba = ctx.getImageData(0, 0, 160, 90).data;
    let total = 0, squares = 0, clipped = 0, changed = 0;
    const previous = window.__lastSample;
    for (let i = 0; i < rgba.length; i += 4) {
      const luma = rgba[i]*.2126 + rgba[i+1]*.7152 + rgba[i+2]*.0722;
      total += luma;
      squares += luma ** 2;
      if (luma >= 252) clipped++;
      if (previous && Math.max(Math.abs(rgba[i]-previous[i]), Math.abs(rgba[i+1]-previous[i+1]),
        Math.abs(rgba[i+2]-previous[i+2]))>3) changed++;
    }
    if (!src) window.__lastSample = rgba;
    const n = rgba.length / 4;
    return {
      size: [img.width, img.height], mean: Math.round(total/n),
      deviation: Math.round(Math.sqrt(squares/n - (total/n)**2)),
      clippedPct: +(100 * clipped/n).toFixed(2),
      changedPct: previous ? +(100 * changed/n).toFixed(2) : undefined,
    };
  }, png ? 'data:image/png;base64,' + png.toString('base64') : null);
}

async function capture(browser, url, width, height, mobile, motorOnly=false) {
  const page = await browser.newPage({
    viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile, hasTouch: mobile,
  });
  page.setDefaultTimeout(180000);
  if (motorOnly) await page.route('**/bicycle.glb', route=>route.fulfill({status:204}));
  const errors = [];
  page.on('pageerror', e => errors.push(e.stack || e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', r => errors.push(`${r.url()} ${r.failure()?.errorText}`));
  try {
    await page.goto(url);
    await page.waitForFunction(() => window.__ready || window.__failure);
    const { metrics, failure } = await page.evaluate(() => ({
      metrics: window.__metrics, failure: window.__failure,
    }));
    if (failure) throw new Error(failure);
    if (v2) {
      const { verifyEstate } = await import('./verify-v2.mjs');
      const result = await verifyEstate(page, { mobile, inspectPixels, dir, quick });
      if (errors.length) throw new Error('Browser errors');
      return { ...result, errors };
    }
    if (riding) {
      const { verifyRide } = await import('./verify-ride.mjs');
      const result = await verifyRide(page, { mobile, motorOnly, inspectPixels, dir });
      if (errors.length) throw new Error('Browser errors');
      return { ...result, errors };
    }
    const canvas = page.locator('canvas');
    const png = await canvas.screenshot();
    const pixels = await inspectPixels(page, png);
    if (pixels.deviation < 12 || pixels.clippedPct > 3 || !metrics.calls || !metrics.tris) {
      throw new Error(`Blank or overexposed render: ${JSON.stringify(pixels)}`);
    }
    if (!quick) {
      // The still capture freezes just the waves. A drag must produce a different frame.
      await page.mouse.move(width*.5, height*.55);
      await page.mouse.down();
      await page.mouse.move(width*.6, height*.52);
      await page.mouse.up();
      await page.waitForFunction(() => window.__metrics.view > 0);
      if (png.equals(await canvas.screenshot())) throw new Error('Camera did not move');
    }
    if (errors.length) throw new Error('Browser errors');
    const file = mobile ? join(tmpdir(), 'relife-preview-mobile.png') : join(dir, 'preview-gate.png');
    await writeFile(file, png);
    const sha256 = createHash('sha256').update(png).digest('hex');
    console.log(JSON.stringify({ file, ...metrics, ...pixels, errors: errors.length, sha256 }));
  } catch (e) {
    console.error('Stage:', await page.evaluate(() => window.__stage).catch(()=> 'page closed'), errors);
    throw e;
  } finally {
    await page.close();
  }
}

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/blender-pipeline/preview${v2?'-v2':''}.html`;
if (process.argv.includes('--serve')) {
  console.log(url);
} else {
  try {
    const require = createRequire(import.meta.url);
    const paths = [dir, join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node')];
    const { chromium } = require(require.resolve('playwright', { paths }));
    const executablePath = [process.env.CHROME_PATH, chromium.executablePath(),
      '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p));
    let chrome;
    async function run(...args) {
      const browser = await chromium.launch({
        executablePath,
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
      });
      chrome = browser.version();
      try {
        return await capture(browser, ...args);
      } finally {
        await browser.close();
      }
    }
    if (v2) {
      const test = url + '?verify';
      const mobileOnly = process.argv.includes('--mobile');
      const desktop = !mobileOnly && await run(test, 1280, 720, false);
      if (!quick || mobileOnly) {
        const mobile = await run(test, 390, 844, true);
        if (desktop) await writeFile(join(dir,'proof-v2','metrics.json'), JSON.stringify({chrome,desktop,mobile},null,2)+'\n');
        console.log('Estate verification passed');
      }
    } else if (riding) {
      const test = url + '?still&verify';
      const fallback = !quick && await run(test, 640, 360, false, true);
      if (fallback) console.log('Motor only', JSON.stringify(fallback));
      const desktop = await run(test, 1280, 720, false);
      if (!quick) {
        const mobile = await run(test, 390, 844, true);
        const results = { chrome, desktop, mobile, fallback };
        await writeFile(join(dir, 'ride-proof', 'metrics.json'), JSON.stringify(results, null, 2)+'\n');
        console.log('Ride verification passed');
      }
    } else {
      await run(url + '?scenic&still', 1600, 900, false);
      if (!quick) await run(url + '?scenic&still', 390, 844, true);
    }
  } finally {
    server.close();
  }
}
