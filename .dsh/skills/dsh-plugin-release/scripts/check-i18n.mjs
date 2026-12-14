#!/usr/bin/env node
// Verify the two client-half dictionaries define the same key set.
// A key in one locale but not the other renders as a raw key for that locale.
// Usage: node scripts/check-i18n.mjs [path/to/client.js]
import { readFileSync } from 'node:fs';

const file = process.argv[2] ?? 'lib/client.js';
const text = readFileSync(file, 'utf8');

const enStart = text.indexOf('const en = {');
const zhStart = text.indexOf('const zh = {');
if (enStart < 0 || zhStart < 0) {
  console.error('Could not find "const en = {" / "const zh = {" in ' + file);
  process.exit(1);
}
const zhEnd = text.indexOf('\n    };', zhStart);
if (zhEnd < 0) {
  console.error('Could not find the end of the zh dictionary in ' + file);
  process.exit(1);
}

const KEY = /^\s{6}([A-Za-z0-9_]+):/gm;
const keys = (slice) => [...new Set([...slice.matchAll(KEY)].map((m) => m[1]))];

const en = keys(text.slice(enStart, zhStart));
const zh = keys(text.slice(zhStart, zhEnd));

const onlyEn = en.filter((k) => !zh.includes(k));
const onlyZh = zh.filter((k) => !en.includes(k));

console.log(`en ${en.length}, zh ${zh.length}`);
if (onlyEn.length || onlyZh.length) {
  console.error('MISMATCH');
  if (onlyEn.length) console.error('  only in en:', onlyEn.join(', '));
  if (onlyZh.length) console.error('  only in zh:', onlyZh.join(', '));
  process.exit(1);
}
console.log('parity OK');
