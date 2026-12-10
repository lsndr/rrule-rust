import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

describe('RRuleSet native iterator', () => {
  it('should not keep iterators alive as long as their set', () => {
    // Every retained iterator adds a level of recursion to the finalizer of the
    // set, so enough of them overflow the stack when it is finalized. Runs in a
    // child process, because that is a segfault.
    const script = `
      const { RRuleSet } = require(${JSON.stringify(resolve(__dirname, '../../src/lib/index.js'))});
      const set = RRuleSet.parse('DTSTART:20240301T000000Z\\nRRULE:FREQ=DAILY');
      for (let i = 0; i < 500000; i++) set.iterator();
    `;

    const child = spawnSync(process.execPath, ['-e', script]);

    expect({ status: child.status, signal: child.signal }).toEqual({
      status: 0,
      signal: null,
    });
  }, 60000);
});
