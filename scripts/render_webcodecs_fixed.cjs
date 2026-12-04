const { chromium } = require('/Users/piaoyinying/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const fs = require('fs');

const start = Number(process.argv[2] ?? 8);
const seconds = Number(process.argv[3] ?? 5);
const output = process.argv[4] ?? '/private/tmp/puyuan-fixed-60.ivf';
const timeScale = Number(process.argv[5] ?? 0.9622222222);
const fps = 60;
const frames = Math.round(seconds * fps);
const width = 2560;
const height = 1440;

(async () => {
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--enable-unsafe-swiftshader'],
  });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, acceptDownloads: true });
  const page = await context.newPage();
  page.on('pageerror', error => console.error('PAGE', error.message));
  await page.goto('file:///Users/piaoyinying/Desktop/Codex/Vibe%20Coding/菩园_优化版_离线漫游.html?promo', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => window.promo && window.sceneReady, null, { timeout: 120000 });
  const download = page.waitForEvent('download', { timeout: 900000 });
  const began = Date.now();
  await page.evaluate(async ({ start, frames, fps, width, height, timeScale }) => {
    const sceneCanvas = document.getElementById('scene');
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { alpha: false });
    const parts = [];
    const encoder = new VideoEncoder({
      output(chunk) {
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        parts.push({ timestamp: chunk.timestamp, data });
      },
      error(error) { throw error; },
    });
    encoder.configure({ codec: 'vp09.00.10.08', width, height, bitrate: 26000000, framerate: fps, latencyMode: 'quality' });
    const totalShot = 56 - 3;
    for (let i = 0; i < frames; i++) {
      const screenTime = start + i / fps * timeScale;
      window.promo.renderAt((3 + totalShot * screenTime / 45) * 1.7);
      context.drawImage(sceneCanvas, 0, 0, width, height);
      const grad = context.createLinearGradient(0, 1220, 0, 1440);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,.35)');
      context.fillStyle = grad;
      context.fillRect(0, 1220, width, 220);
      context.fillStyle = '#f3eadb';
      context.font = '500 38px serif';
      context.fillText('菩园  PUYUAN VILLA', 90, 112);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * 1000000 / fps) });
      encoder.encode(frame, { keyFrame: i % fps === 0 });
      frame.close();
      while (encoder.encodeQueueSize > 3) await new Promise(resolve => setTimeout(resolve, 5));
      if (i % 60 === 0) console.log('fixed frame', i, '/', frames);
    }
    await encoder.flush();
    encoder.close();
    const header = new Uint8Array(32);
    const view = new DataView(header.buffer);
    header.set([68,75,73,70], 0);
    view.setUint16(4, 0, true);
    view.setUint16(6, 32, true);
    header.set([86,80,57,48], 8);
    view.setUint16(12, width, true);
    view.setUint16(14, height, true);
    view.setUint32(16, fps, true);
    view.setUint32(20, 1, true);
    view.setUint32(24, parts.length, true);
    const blobParts = [header];
    for (const [index, chunk] of parts.entries()) {
      const frameHeader = new Uint8Array(12);
      const frameView = new DataView(frameHeader.buffer);
      frameView.setUint32(0, chunk.data.length, true);
      frameView.setBigUint64(4, BigInt(index), true);
      blobParts.push(frameHeader, chunk.data);
    }
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(new Blob(blobParts, { type: 'video/x-ivf' }));
    anchor.download = 'puyuan-fixed-60.ivf';
    anchor.click();
  }, { start, frames, fps, width, height, timeScale });
  const file = await download;
  await file.saveAs(output);
  console.log('DONE', frames, 'frames', Date.now() - began, 'ms', fs.statSync(output).size, 'bytes');
  await browser.close();
})().catch(error => { console.error(error); process.exitCode = 1; });
