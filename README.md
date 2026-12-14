# rrule-rust

[![npm version](https://badge.fury.io/js/rrule-rust.svg)](https://badge.fury.io/js/rrule-rust)
[![npm downloads/month](https://img.shields.io/npm/dm/rrule-rust.svg)](https://www.npmjs.com/package/rrule-rust)
[![npm downloads](https://img.shields.io/npm/dt/rrule-rust.svg)](https://www.npmjs.com/package/rrule-rust)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/lsndr/rrule-rust/blob/master/LICENSE.md)

`rrule-rust` is a library for handling recurrence rules, powered by a [vendored version](lib/vendor/rrule/VENDORED.md) of Rust's [rrule](https://crates.io/crates/rrule) crate, with dates and timezones from [jiff](https://crates.io/crates/jiff).

> 🚀 It provides significant performance improvements over pure JavaScript implementation, especially when working with non-UTC timezones.

1. [Quick Start](#quick-start)
2. [Performance](#performance)

## Quick Start

Install the package using npm:

```
npm i rrule-rust
```

For more usage examples and advanced scenarios, see the [tests directory](https://github.com/lsndr/rrule-rust/tree/master/tests) in the repository.

```typescript
import { RRule, RRuleSet, Frequency, DateTime, DtStart } from 'rrule-rust';

const rrule = new RRule({
  frequency: Frequency.Daily,
  count: 5,
});
const set = new RRuleSet({
  dtstart: new DtStart(DateTime.local(1997, 9, 2, 9, 0, 0), 'US/Eastern'),
  rrules: [rrule],
});

const dates = set.all(); // [ DateTime, DateTime, DateTime, DateTime, DateTime ]
const asString = set.toString(); // DTSTART;TZID=US/Eastern:19970902T090000\nFREQ=DAILY;COUNT=5;BYHOUR=9;BYMINUTE=0;BYSECOND=0
```

## Performance

**Test Environment:**

- **Host:** MacBook Pro, 14-inch, 2023
- **OS:** macOS 27.2.1 (26B131)
- **Processor:** Apple M3 Pro
- **Memory:** 36 GB LPDDR5
- **Node.js:** v24.16.0

**Test Case:** Generating 30 daily occurrences using `rruleSet.all()`

#### UTC Timezone

| Implementation   | Without Cache  | With Cache        |
| ---------------- | -------------- | ----------------- |
| **rrule-rust**   | ~530,000 ops/s | ~14,000,000 ops/s |
| **rrule (node)** | ~18,000 ops/s  | ~1,200,000 ops/s  |

#### Other Timezone (Pacific/Kiritimati)

| Implementation   | Without Cache  | With Cache        |
| ---------------- | -------------- | ----------------- |
| **rrule-rust**   | ~500,000 ops/s | ~14,000,000 ops/s |
| **rrule (node)** | ~420 ops/s     | ~1,200,000 ops/s  |

Every benchmark case runs in its own process, so that cases do not affect each other.

**Run benchmarks yourself:**

```bash
npm run benchmark
```

## License

`rrule-rust` is [MIT licensed](LICENSE.md).
