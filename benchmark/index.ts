import { execFileSync } from 'node:child_process';
import * as b from 'benny';
import * as Node from 'rrule';
import * as Rust from '../src';

function buildRust(tzid: string, count: number) {
  const rrule = new Rust.RRule({
    frequency: Rust.Frequency.Daily,
    count,
    interval: 1,
  });
  const setCached = new Rust.RRuleSet({
    dtstart: new Rust.DtStart(
      Rust.DateTime.local(2023, 2, 21, 23, 59, 0),
      tzid,
    ),
    rrules: [rrule],
  });
  const setNoCache = new Rust.RRuleSet({
    dtstart: new Rust.DtStart(
      Rust.DateTime.local(2023, 2, 21, 23, 59, 0),
      tzid,
    ),
    rrules: [rrule],
  });
  setNoCache.cache.disable();

  return {
    setCached,
    setNoCache,
  };
}

function buildNode(tzid: string, count: number) {
  const rruleCached = new Node.RRule({
    freq: Node.RRule.DAILY,
    dtstart: new Date(Date.UTC(2023, 2, 21, 23, 59, 0)),
    tzid,
    count,
    interval: 1,
  });
  const setCached = new Node.RRuleSet();
  setCached.rrule(rruleCached);

  const rruleNoCache = new Node.RRule({
    freq: Node.RRule.DAILY,
    dtstart: new Date(Date.UTC(2023, 2, 21, 23, 59, 0)),
    tzid,
    count,
    interval: 1,
  });
  rruleNoCache._cache = null;
  const setNoCache = new Node.RRuleSet();
  setNoCache._cache = null;
  setNoCache.rrule(rruleNoCache);

  return {
    setCached,
    rruleCached,
    rruleNoCache,
    setNoCache,
  };
}

function cases(tzid: string, count: number): [string, () => void][] {
  const rust = buildRust(tzid, count);
  const node = buildNode(tzid, count);
  const after = Rust.DateTime.local(2023, 3, 1, 0, 0, 0);
  const before = Rust.DateTime.local(2023, 3, 10, 0, 0, 0);
  // The native binding without the JS wrapper around it
  const raw = rust.setNoCache.toRust();

  return [
    [
      'rruleSet.all() (rust)',
      () => {
        rust.setNoCache.all();
      },
    ],
    [
      '...rruleSet (rust)',
      () => {
        // eslint-disable-next-line @typescript-eslint/no-unused-expressions -- Required for benchmark
        [...rust.setNoCache];
      },
    ],
    [
      'rruleSet.between() (rust)',
      () => {
        rust.setNoCache.between(after, before);
      },
    ],
    [
      'rruleSet.all() (rust, native only)',
      () => {
        raw.all();
      },
    ],
    [
      'rruleSet.all() (rust, cache)',
      () => {
        rust.setCached.all();
      },
    ],
    [
      '...rruleSet (rust, cache)',
      () => {
        // eslint-disable-next-line @typescript-eslint/no-unused-expressions -- Required for benchmark
        [...rust.setCached];
      },
    ],
    [
      'rrule.all() (node)',
      () => {
        // reset cache
        node.rruleNoCache.all();
      },
    ],
    [
      'rruleSet.all() (node)',
      () => {
        node.setNoCache.all();
      },
    ],
    [
      'rrule.all() (node, cache)',
      () => {
        node.rruleCached.all();
      },
    ],
    [
      'rruleSet.all() (node, cache)',
      () => {
        node.setCached.all();
      },
    ],
  ];
}

/** Runs one case, so that no other case can affect its JIT state or heap. */
async function runCase(tzid: string, count: number, index: number) {
  const [name, run] = cases(tzid, count)[index]!;
  const zone = tzid === 'UTC' ? 'UTC' : 'Other';

  await b.suite(`${zone} TZ, ${count} dates`, b.add(name, run), b.cycle());
}

/** Starts this script once per case. */
function runAll() {
  for (const count of [30, 365]) {
    for (const tzid of ['UTC', 'Pacific/Kiritimati']) {
      cases(tzid, count).forEach((_, index) => {
        execFileSync(
          process.execPath,
          [
            '--require',
            'ts-node/register',
            __filename,
            tzid,
            String(count),
            String(index),
          ],
          { stdio: 'inherit' },
        );
      });
    }
  }
}

async function main() {
  const [tzid, count, index] = process.argv.slice(2);

  if (tzid === undefined) {
    runAll();
  } else {
    await runCase(tzid, Number(count), Number(index));
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
