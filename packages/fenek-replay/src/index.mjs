import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const assetRoot = new URL('../assets/', import.meta.url);
const bundle = JSON.parse(readFileSync(new URL('../bundle.json', import.meta.url), 'utf8'));
export const runId = 'kenya-short-rains';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function check(name, bytes, expected) {
  if (hash(bytes) !== expected) throw new Error(`Artifact integrity check failed: ${name}`);
}
export function verifyBundle() {
  for (const [name, expected] of Object.entries(bundle.files)) {
    check(name, readFileSync(new URL(name, assetRoot)), expected);
  }
}
export function verifyExport(directory) {
  for (const [name, expected] of Object.entries(bundle.files)) {
    check(name, readFileSync(join(directory, name)), expected);
  }
}
export function replay(directory) {
  verifyBundle();
  mkdirSync(directory);
  for (const name of Object.keys(bundle.files)) {
    writeFileSync(join(directory, name), readFileSync(new URL(name, assetRoot)), { flag: 'wx' });
  }
}
