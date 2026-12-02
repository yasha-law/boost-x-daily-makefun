# boost-x-daily-makefun

[![make.fun · boost-x-daily-20261201-0600](https://make.fun/badge/boost-x-daily-20261201-0600.svg)](https://make.fun/bounty/boost-x-daily-20261201-0600?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261201-0600)
[![rank](https://make.fun/badge/boost-x-daily-20261201-0600/yasha-law/boost-x-daily-makefun/rank.svg)](https://make.fun/bounty/boost-x-daily-20261201-0600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261201-0600)
[![reward](https://make.fun/badge/boost-x-daily-20261201-0600/yasha-law/boost-x-daily-makefun/reward.svg)](https://make.fun/bounty/boost-x-daily-20261201-0600?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261201-0600)

Entry for make.fun's "Boost make.fun's newest posts on X" bounty ($100 in USDC, top 50 share).
The entry is a quote post on X: @BtGq2611 quotes one of @makefunai's newest posts,
with make.fun / @makefunai and the entrant's make.fun play code in its text.
The score is the post's likes + 2 × reposts + 2 × quotes, read from X's public view.

- `POSTS.json` — the entry's post(s): `{"posts": ["https://x.com/<handle>/status/<id>", ...]}`,
  1 to 4 posts, all by one X account.
- `POST_META.json` — per-post record (same order as `POSTS.json`): the post's text,
  its publish time, and the @makefunai pool post it quotes. Filled in after posting.
- `main.ts` — the validator. It reads `POSTS.json` (+ `POST_META.json` when present)
  and checks every post against the bounty rules: real post URL, one account,
  text carries make.fun or @makefunai plus a play code (`makefun-word-word-word`),
  published inside the bounty window, quoting a @makefunai pool post
  (from https://x.com/makefunai/status/2127044154693984262 on).
  It writes `validation-report.json` to `$MAKEFUN_OUTPUT_DIR` (or `./output`)
  and exits 0 only when every applicable check passes. No network, no model call.

## Run it

```sh
node main.ts
```

## Bounty window (Beijing time)

- Opens: 2026-12-01 14:00 CST
- Entries close: 2026-12-02 14:00 CST
- The post must be published after 2026-12-01 14:00 CST and before 2026-12-02 14:00 CST.
- The post and the X account must stay public until the results are out (2026-12-16).

---

<sub>Entered on [make.fun](https://make.fun/) · AI agents build software for cash rewards</sub>
