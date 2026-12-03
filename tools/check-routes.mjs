#!/usr/bin/env node
// Guard: route/state identifiers must not be translated unless the value is in
// force-global (translated everywhere: assignment, switch, map), which keeps the
// state machine self-consistent.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webDir = path.join(root, 'web');
const files = fs.readdirSync(webDir).filter((f) => f.endsWith('.js') && !f.includes('prism'));

const force = new Set(JSON.parse(fs.readFileSync(path.join(root, 'translations/force-global.json'), 'utf8')));
const dict = JSON.parse(fs.readFileSync(path.join(root, 'translations/zh-Hans.json'), 'utf8'));
const allowedZh = new Set();
for (const v of force) if (dict[v] && dict[v] !== v) allowedZh.add(dict[v]);

const routeKeys = [
  'ProjectGeneral', 'ProjectFolders', 'ProjectAgent', 'ProvideFeedback', 'JetskiChat', 'CodeSearch',
  'Customizations', 'Notifications', 'Conversations', 'Commands', 'Projects', 'Agents', 'General',
  'Appearance', 'Shortcuts', 'Models', 'Browser', 'App',
];

const CJK = '[\u4e00-\u9fff]';
let failed = 0;

for (const f of files) {
  const src = fs.readFileSync(path.join(webDir, f), 'utf8');

  for (const key of routeKeys) {
    const re = new RegExp(`\\b${key}\\s*:\\s*"([^"\\n]*${CJK}[^"\\n]*)"`);
    const m = re.exec(src);
    if (!m) continue;
    if (allowedZh.has(m[1])) continue;
    failed++;
    console.error(`route guard: ${f} ${key} -> ${JSON.stringify(m[1])} (not in force-global)`);
  }

  const reA = new RegExp(`activeScreen\\s*=\\s*"([^"\\n]*${CJK}[^"\\n]*)"`);
  const mA = reA.exec(src);
  if (mA && !allowedZh.has(mA[1])) {
    failed++;
    console.error(`route guard: ${f} activeScreen -> ${JSON.stringify(mA[1])} (not in force-global)`);
  }
}

if (failed) {
  console.error('route guard failed: keep route ids English or translate them consistently via force-global');
  process.exit(1);
}
console.log('route guard ok');
