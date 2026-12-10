# Vendored rrule

This is a copy of [`rrule`](https://crates.io/crates/rrule) 0.14.0 with changes
that make recurrence expansion faster. The root `Cargo.toml` swaps it in for the
crates.io version through `[patch.crates-io]`. The crate is licensed
`MIT OR Apache-2.0` (see https://github.com/fmeringdal/rust-rrule).

## Local changes

None of them changes which dates are generated.

- `src/iter/iterinfo.rs`: `YearInfo` is rebuilt only when the year changes.
  Upstream rebuilt it for every period unless the rule had an nth weekday.
- `src/iter/iterinfo.rs`, `src/iter/rrule_iter.rs`: `get_dayset` fills a buffer
  owned by `RRuleIter` instead of allocating a `Vec` per period.
- `src/iter/rruleset_iter.rs`: the pending date of each rrule is kept in a `Vec`
  instead of a `HashMap`.
- `src/iter/utils.rs`, `src/iter/pos_list.rs`, `src/iter/rrule_iter.rs`:
  `add_time_to_date_cached` reuses the UTC offset of the previous occurrence
  while it still applies (`Tz::local_window` from the vendored `chrono-tz`).
- `src/core/mod.rs`: `RRuleOffset` is visible inside the crate.
- `src/lib.rs`: `missing_docs` is allowed.
- `Cargo.toml`: depends on `chrono-tz` 0.10.4 and points to the vendored copy
  when the crate is built on its own.

## Testing

```sh
cargo test --manifest-path lib/vendor/rrule/Cargo.toml --features exrule
cargo test --manifest-path lib/vendor/chrono-tz/Cargo.toml --test local_window
```
