# Vendored chrono-tz

This is a copy of [`chrono-tz`](https://crates.io/crates/chrono-tz) with
current IANA timezone data. The root `Cargo.toml` swaps it in for the crates.io
version through `[patch.crates-io]`, so the `rrule` crate uses it too.

- Upstream crate: chrono-tz 0.10.4 (repository archived, tzdata frozen at 2025b)
- IANA tzdata: 2026f

The only local changes are `tz/` (IANA source files), the `src/prebuilt/`
tables generated from it, `rustfmt.toml` (keeps the root formatter out) and
this file.

## Why

Upstream stopped updating chrono-tz, so recurrence expansion went on using old
offsets. For example, `America/Vancouver` kept falling back after BC moved to
permanent UTC−07 (see https://github.com/lsndr/rrule-rust/issues/849).

## Refreshing

```sh
npm run tzdata:update            # latest release
npm run tzdata:update -- 2026f   # a specific release
```

The script downloads the release from data.iana.org, replaces the files in
`tz/` and regenerates `src/prebuilt/` with upstream's `codegen` test. The
weekly `tzdata` GitHub workflow runs it and opens a PR whenever IANA publishes
a new release.
