#!/usr/bin/env node
import { runId, replay, verifyBundle, verifyExport } from '../src/index.mjs';
import { join } from 'node:path';
const usage = 'FENEK recorded replay; no live execution\nfenek-replay list\nfenek-replay verify [export-directory]\nfenek-replay replay kenya-short-rains --output NEW-DIRECTORY';
const args = process.argv.slice(2);
try {
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) console.log(usage);
  else if (args.length === 1 && args[0] === '--version') console.log('0.1.0');
  else if (args.length === 1 && args[0] === 'list') console.log(`${runId}: When did Kenya's short rains begin? (recorded replay)`);
  else if (args[0] === 'verify' && [1, 2].includes(args.length)) {
    if (args.length === 1) verifyBundle(); else verifyExport(args[1]);
    console.log('Expected artifact hashes verified; extra files are not checked. Not scientific validation.');
  } else if (args.length === 4 && args[0] === 'replay' && args[1] === runId && args[2] === '--output') {
    replay(args[3]);
    console.log(`Recorded replay; no live execution. Open ${join(args[3], 'report.html')}`);
  } else throw new Error(usage);
} catch (error) {
  console.error(`fenek-replay: ${error.message}`);
  process.exitCode = 1;
}
