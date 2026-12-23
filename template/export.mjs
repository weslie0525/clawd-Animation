// 用本机 Chrome（无头）逐帧渲染，交给 ffmpeg 合成 MP4。不用装 npm 包，需要 Node 22+、Chrome、ffmpeg。
//   node export.mjs                          -> out/index.mp4（全片）
//   node export.mjs --stills=2.5,6,11.5      -> out/still_2.5.png …（抽帧检查，几秒就好）
//   node export.mjs --from=5 --to=9          -> 只导一段
//   node export.mjs --test                   -> 每 0.25 秒试画一帧，只报错不出图（改完代码先跑这个）
//   node export.mjs --page=gallery.html      -> 导出转场陈列室；也可以是 ../examples/button/index.html，结果写在那个网页旁边的 out/
//   其他：--fps=60  --chrome=路径  --ffmpeg=路径  --out=out/xxx.mp4
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const CHROME = args.chrome || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
if (!CHROME) throw new Error('没找到 Chrome，用 --chrome=路径 指定');
const pageFile = path.resolve(dir, args.page || 'index.html'), page = path.basename(pageFile), root = path.dirname(pageFile), fps = +(args.fps || 30), outDir = path.join(root, 'out'); mkdirSync(outDir, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500), sleep = ms => new Promise(r => setTimeout(r, ms));

const prof = mkdtempSync(path.join(tmpdir(), 'clawd-chrome-'));      // 独立的临时配置，不碰你平时用的 Chrome
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--no-first-run', '--hide-scrollbars', '--mute-audio',
  '--force-device-scale-factor=1', pathToFileURL(pageFile).href + '?export=1'], { stdio: 'ignore' });
let ws;
try {
  let url;
  for (let i = 0; i < 100 && !url; i++) {
    try { url = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(p => p.type === 'page' && p.url.includes(page))?.webSocketDebuggerUrl; } catch {}
    if (!url) await sleep(200);
  }
  if (!url) throw new Error('Chrome 没有启动成功');
  ws = new WebSocket(url); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); pend.get(m.id)?.(m); pend.delete(m.id); };
  const ev = async expression => {
    const m = await new Promise(r => { pend.set(++id, r); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
    if (m.result?.exceptionDetails) throw new Error(m.result.exceptionDetails.exception?.description || '页面报错');
    return m.result.result.value;
  };
  let ready = false; for (let i = 0; i < 100 && !ready; i++) { ready = await ev('window.__ready === true'); if (!ready) await sleep(100); }
  if (!ready) throw new Error('页面没有就绪，用浏览器打开看看控制台报什么错');

  if (args.test) {
    const dur = await ev('__dur'); let bad = 0, n = 0;
    for (let t = 0; t <= dur; t += 0.25, n++) { try { await ev(`__frame(${t}, 'image/jpeg', 0.1)`); } catch (e) { if (bad++ < 5) console.log(`✗ ${t}s 画的时候报错：${String(e.message).split('\n').slice(0, 2).join(' ')}`); } }
    console.log(bad ? `✗ 试画 ${n} 帧，${bad} 帧报错` : `✓ 试画 ${n} 帧，没有报错`); if (bad) process.exitCode = 1;
  } else if (args.stills) {
    for (const s of String(args.stills).split(',')) { const f = path.join(outDir, `still_${s}.png`); writeFileSync(f, Buffer.from(await ev(`__frame(${+s}, 'image/png')`), 'base64')); console.log(f); }
  } else {
    const from = +(args.from || 0), to = +(args.to || await ev('__dur')), audio = path.join(root, await ev('__audio')), out = path.resolve(root, args.out || `out/${path.parse(page).name}.mp4`);
    const ff = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-'];
    if (existsSync(audio)) ff.push('-ss', String(from), '-t', String(to - from), '-i', audio, '-c:a', 'aac', '-b:a', '192k'); else console.log('没有找到配乐，先导出无声版（node make-audio.js 可以生成）');
    ff.push('-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out);
    const p = spawn(args.ffmpeg || 'ffmpeg', ff, { stdio: ['pipe', 'inherit', 'inherit'] }), closed = once(p, 'close'), n = Math.round((to - from) * fps), t0 = Date.now();
    for (let f = 0; f < n; f++) {
      if (!p.stdin.write(Buffer.from(await ev(`__frame(${(from + f / fps).toFixed(4)})`), 'base64'))) await once(p.stdin, 'drain');
      if (f % 150 === 0) console.log(`帧 ${f}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    p.stdin.end(); const [code] = await closed; if (code !== 0) throw new Error('ffmpeg 退出码 ' + code);
    console.log('完成：' + out);
  }
} finally {
  try { ws?.close(); } catch {}
  chrome.kill(); await sleep(500);
  try { rmSync(prof, { recursive: true, force: true }); } catch {}
}
