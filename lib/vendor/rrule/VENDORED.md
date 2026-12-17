# Vendored rrule

This is a copy of [`rrule`](https://crates.io/crates/rrule) 0.14.0 with changes
that port it to `jiff` and make recurrence expansion faster. The root `Cargo.toml` swaps it in for the
crates.io version through `[patch.crates-io]`. The crate is licensed
`MIT OR Apache-2.0` (see https://github.com/fmeringdal/rust-rrule).

## Local changes

### Port from chrono and chrono-tz to jiff

`chrono-tz` is archived, so dates and timezones come from
[`jiff`](https://crates.io/crates/jiff) instead. Its bundled tzdata
(`jiff-tzdb`) is used on every platform.

This changes the public API and some behavior:

- `DateTime` replaces `chrono::DateTime<Tz>`, `Month` replaces `chrono::Month`
  and `Weekday` is `jiff::civil::Weekday`.
- `Tz` is a single IANA timezone. `Tz::LOCAL` and floating times (without `Z`
  and `TZID`) are not supported.
- Years are limited to -9999..=9999.
- Daylight saving time keeps being applied after 2099. `chrono-tz` stopped there.
- The examples were removed.

### Larger INTERVAL

`INTERVAL` is `u32` instead of `u16`, so values above 65535 are accepted as RFC 5545
allows. The increments in `src/iter/counter_date.rs` use checked arithmetic and
return an iteration error instead of overflowing.

### Speed

None of these changes which dates are generated.

- `src/iter/iterinfo.rs`: `YearInfo` is rebuilt only when the year changes.
  Upstream rebuilt it for every period unless the rule had an nth weekday.
- `src/iter/iterinfo.rs`, `src/iter/rrule_iter.rs`: `get_dayset` fills a buffer
  owned by `RRuleIter` instead of allocating a `Vec` per period.
- `src/iter/rruleset_iter.rs`: the pending date of each rrule is kept in a `Vec`
  instead of a `HashMap`.
- `src/iter/utils.rs`, `src/iter/pos_list.rs`, `src/iter/rrule_iter.rs`:
  `add_time_to_date_cached` reuses the UTC offset of the previous occurrence
  while it still applies (`Tz::local_window`).
- `src/core/calendar.rs`: calendar arithmetic on plain integers.
- `src/iter/counter_date.rs`: hourly and minutely rules detect loops with a
  bitmask instead of a `HashSet`.
- `src/lib.rs`: `missing_docs` is allowed.

## Testing

```sh
cargo test --manifest-path lib/vendor/rrule/Cargo.toml --features exrule,serde
```
