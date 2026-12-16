import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { replay, verifyBundle, verifyExport } from '../src/index.mjs';
const cli = fileURLToPath(new URL('../bin/cli.mjs', import.meta.url));
test('actual CLI replays exact map; repeatable export rejects overwrite and detects tampering', () => {
  const temp = mkdtempSync(join(tmpdir(), 'fenek-node-test-'));
  try {
    verifyBundle();
    const a = join(temp, 'a'), b = join(temp, 'b');
    const run = spawnSync(process.execPath, [cli, 'replay', 'kenya-short-rains', '--output', a], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    replay(b);
    verifyExport(a);
    for (const name of ['record.json', 'report.html', 'NOTICE', 'LICENSE', 'manifest.json']) {
      assert.deepEqual(readFileSync(join(a, name)), readFileSync(join(b, name)));
    }
    const report = readFileSync(join(a, 'report.html'), 'utf8');
    const record = JSON.parse(readFileSync(join(a, 'record.json'), 'utf8'));
    const png = report.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/)[1];
    assert.equal(createHash('sha256').update(Buffer.from(png, 'base64')).digest('hex'), record.display_map_sha256);
    for (const text of ['Not run', 'Timing not recorded', 'no live execution', 'censored']) assert.ok(report.includes(text));
    assert.throws(() => replay(a));
    assert.equal(readFileSync(join(a, 'report.html'), 'utf8'), report);
    writeFileSync(join(a, 'report.html'), 'altered');
    assert.throws(() => verifyExport(a), /integrity/);
    assert.notEqual(spawnSync(process.execPath, [cli, 'verify', a]).status, 0);
    rmSync(join(b, 'NOTICE'));
    assert.throws(() => verifyExport(b));
    assert.notEqual(spawnSync(process.execPath, [cli, 'replay', 'invented', '--output', join(temp, 'bad')]).status, 0);
  } finally {
    // Only the unique directory created by mkdtemp above is removed.
    rmSync(temp, { recursive: true });
  }
});
