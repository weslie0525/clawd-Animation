// 新建一部片子：把引擎和一份起始时间轴拷到新目录，之后只在新目录里改。
//   node new.mjs ../my-film                 从空白片子开始
//   node new.mjs ../my-film --from=button   从某个例子开始（blank / button / template）
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const target = args.find(a => !a.startsWith('--')), from = (args.find(a => a.startsWith('--from=')) || '--from=blank').slice(7);
if (!target) { console.log('用法：node new.mjs 新目录 [--from=blank|button|template]'); process.exit(1); }
const dst = path.resolve(target), src = from === 'template' ? path.join(root, 'template') : path.join(root, 'examples', from);
if (!existsSync(path.join(src, 'timeline.js'))) { console.log('没有这个例子：' + from); process.exit(1); }
if (existsSync(dst) && readdirSync(dst).length) { console.log('目录不是空的，换一个名字：' + dst); process.exit(1); }   // 不覆盖别人的东西
mkdirSync(dst, { recursive: true });
for (const f of ['clawd.js', 'engine.js', 'style.css', 'make-audio.js', 'check.js', 'export.mjs', 'sheet.py']) cpSync(path.join(root, 'template', f), path.join(dst, f));
for (const f of ['timeline.js', 'scenes.js']) cpSync(path.join(src, f), path.join(dst, f));
writeFileSync(path.join(dst, 'index.html'), readFileSync(path.join(src, 'index.html'), 'utf8').replaceAll('../../template/', ''));
console.log(`建好了：${dst}\n接下来改 timeline.js 和 scenes.js，然后运行：\n  node check.js && node make-audio.js && node export.mjs --test`);
