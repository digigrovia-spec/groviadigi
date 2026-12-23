/* Renders the six card clips from clips.html.  Needs ffmpeg, Google Chrome and playwright-core:
     npm i --no-save playwright-core && node render.js [name ...] [wide|tall]     (add --stills DIR for preview frames only)
   10.5s are drawn and the last half second is faded into the first, so the 10s loop has no jump. */
const { chromium } = require('playwright-core'), { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), { once } = require('events');
const FPS = 30, N = 315, SIZE = { wide: [1120, 770], tall: [800, 1000] };   // tall: phones
const pub = path.join(__dirname, '../../public/work');
const OUT = { automation: 'cards/automation', solar: 'video/solar-crm-diagram', website: 'cards/website', datatool: 'cards/datatool', outbound: 'cards/outbound', dashboard: 'cards/dashboard' };
const args = process.argv.slice(2), si = args.indexOf('--stills'), stills = si >= 0 ? args.splice(si, 2)[1] : null;
async function one(b, name, shape) {
  const [width, height] = SIZE[shape];
  const p = await b.newPage({ viewport: { width, height } });
  await p.goto('file://' + path.join(__dirname, 'clips.html') + '?render&c=' + name + (shape === 'tall' ? '&tall' : ''));
  await p.evaluate(() => document.fonts.ready);
  const at = async (t, o) => { await p.evaluate(x => seek(x), t); return p.screenshot(o); };
  if (stills) { for (const t of [1.5, 4.5, 7, 9.4]) await at(t, { path: `${stills}/${name}-${shape}-${t}.png` }); return p.close(); }
  const out = path.join(pub, OUT[name]) + (shape === 'tall' ? '-tall' : '');
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-filter_complex',
    `[0]split[x][y];[x]trim=start_frame=15,setpts=PTS-STARTPTS[a];[y]trim=end_frame=15,setpts=PTS-STARTPTS[b];[a][b]xfade=transition=fade:duration=0.5:offset=9.5,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'veryslow', '-tune', 'animation', '-crf', '27', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-g', '150', '-an', '-movflags', '+faststart', out + '.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = once(ff, 'close');
  for (let i = 0; i < N; i++) { const s = await at(i / FPS, { type: 'jpeg', quality: 98 }); if (!ff.stdin.write(s)) await once(ff.stdin, 'drain'); }
  ff.stdin.end(); const [code] = await done; if (code) throw new Error(name + ': ffmpeg failed');
  // poster: a frame from near the end, as webp straight from Chrome (many ffmpeg builds have no webp encoder)
  await p.evaluate(() => seek(9)); const cdp = await p.context().newCDPSession(p);
  fs.writeFileSync(out + '.webp', Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'webp', quality: 80 })).data, 'base64'));
  await p.close(); console.log('done', name, shape);
}
(async () => { const b = await chromium.launch({ channel: 'chrome' }); const only = ['wide', 'tall'].filter(x => args.includes(x)), names = args.filter(x => OUT[x]);
  const jobs = (only.length ? only : ['wide', 'tall']).flatMap(x => (names.length ? names : Object.keys(OUT)).map(n => [n, x]));
  for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map(([n, x]) => one(b, n, x))); await b.close(); })();
