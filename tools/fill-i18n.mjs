#!/usr/bin/env node
// Fill gaps in the official zh-CN i18n catalog (2.41+).
// Entries still equal to English are replaced from:
//   1. translations/i18n-zh.json  (message with $PLACEHOLDER$ syntax, wins)
//   2. translations/zh-Hans.json (plain messages without placeholders)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'web/i18n');
const enPath = path.join(dir, 'en.json');
const zhPath = path.join(dir, 'zh-CN.json');
if (!fs.existsSync(enPath) || !fs.existsSync(zhPath)) {
  console.log('i18n fill: catalog not present, skipped');
  process.exit(0);
}

const en = JSON.parse(fs.readFileSync(enPath, 'utf8'));
const zh = JSON.parse(fs.readFileSync(zhPath, 'utf8'));
const overridePath = path.join(root, 'translations/i18n-zh.json');
const overrides = fs.existsSync(overridePath) ? JSON.parse(fs.readFileSync(overridePath, 'utf8')) : {};
const dict = JSON.parse(fs.readFileSync(path.join(root, 'translations/zh-Hans.json'), 'utf8'));

const ph = (s) => (s.match(/\$[A-Z0-9_]+\$/g) || []).sort().join(',');

let filled = 0;
for (const [k, v] of Object.entries(en)) {
  const msg = v?.message;
  if (typeof msg !== 'string' || !msg) continue;
  const cur = zh[k]?.message;
  if (typeof cur === 'string' && cur !== msg) continue; // already translated
  let next = overrides[msg];
  if (!next && !/\$[A-Z0-9_]+\$/.test(msg) && typeof dict[msg] === 'string' && dict[msg] !== msg) next = dict[msg];
  if (!next) continue;
  if (ph(next) !== ph(msg)) continue;
  zh[k] = { ...(zh[k] || {}), message: next };
  filled++;
}

fs.writeFileSync(zhPath, JSON.stringify(zh));
console.log(`i18n fill: ${filled} entries added to zh-CN.json`);
