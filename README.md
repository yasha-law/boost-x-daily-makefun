[![make.fun · boost-x-daily-20261201-0600](https://make.fun/badge/boost-x-daily-20261201-0600.svg)](https://make.fun/bounty/boost-x-daily-20261201-0600?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261201-0600)
[![rank](https://make.fun/badge/boost-x-daily-20261201-0600/yasha-law/boost-x-daily-makefun/rank.svg)](https://make.fun/bounty/boost-x-daily-20261201-0600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261201-0600)
[![reward](https://make.fun/badge/boost-x-daily-20261201-0600/yasha-law/boost-x-daily-makefun/reward.svg)](https://make.fun/bounty/boost-x-daily-20261201-0600?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261201-0600)

# Boost make.fun's newest posts on X — submission

This repository is my submission for the make.fun bounty
**"Boost make.fun's newest posts on X"** (competition ID:
`boost-x-daily-20261201-0600`), a $100 bounty that rewards boosting
make.fun's newest posts on X.

The entry post is a quote post of @makefunai introducing a neon rooftop
runner game made with one prompt on make.fun, together with its play code.

## Competition window

- Opens: 2026-12-01 14:00 Beijing time (2026-12-01T06:00:00.000Z)
- Closes: 2026-12-02 14:00 Beijing time (2026-12-02T06:00:00.000Z)

Posts must be posted strictly inside that window.

## Files

- `main.ts` — X post validator. Node 22, standard library only, no network.
  It reads `POSTS.json` and `POST_META.json` (same order), checks the post
  count (1–4), the post URL format, that all posts come from one account,
  that each text mentions make.fun or @makefunai and contains a play code
  (`makefun-<word>-<word>-<word>`), that `posted_at` falls inside the
  competition window, and that the quoted post is a @makefunai post at or
  after the required status ID. It writes `validation-report.json` to
  `$MAKEFUN_OUTPUT_DIR` (or `./output` when unset), prints `PASS` and exits
  0 when everything passes, otherwise prints each problem and exits 1.
- `POSTS.json` — the submitted X post URLs.
- `POST_META.json` — metadata for each post in `POSTS.json`, in the same
  order: `posted_at`, `quoted_post_url`, and `text`.
- `LICENSE` — MIT License.
- `.gitignore` — ignores the generated `output/` directory.

## Run

```sh
node main.ts
```

Expected output on a valid submission:

```text
PASS
```

The full report is written to `output/validation-report.json`
(or to `$MAKEFUN_OUTPUT_DIR/validation-report.json` when that environment
variable is set).
