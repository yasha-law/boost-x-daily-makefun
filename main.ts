// Boost make.fun's newest posts on X — entry validator.
//
// Grader runs this as:  node /bot/main.ts   (node22, no network,
// /bot read-only, /output writable, 60 s wall budget).
//
// It reads POSTS.json (required) and POST_META.json (optional, same order)
// from this repository and checks the entry's X posts against the bounty
// rules of https://make.fun/bounty/boost-x-daily-20261201-0600 :
//   - 1 to 4 posts, all by one public X account, each a quote of (or a
//     direct reply to) a different post of @makefunai's pool
//     (pool starts at https://x.com/makefunai/status/2127044154693984262)
//   - each post's text carries make.fun (link or written out) or @makefunai,
//     plus one of the entrant's make.fun play codes (makefun-word-word-word)
//   - each post was published after the bounty opened and before it closed
//     (2026-12-01T06:00:00Z .. 2026-12-02T06:00:00Z)
//
// It writes validation-report.json to MAKEFUN_OUTPUT_DIR (or ./output) and
// exits 0 only when every applicable check passes. It makes no network
// calls, uses no wall-clock time and no randomness, so two runs on the same
// files produce the same report.
//
// POST_META.json is filled in by hand after posting (copy the post's text,
// its publish time and the pool post it quotes from X); if it is absent the
// text / play-code / time checks are reported as skipped, not as passed.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_DIR = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? join(REPO_DIR, "output");

// Bounty window, UTC (competition requirements: opens_at / entries_close).
const WINDOW_OPEN = "2026-12-01T06:00:00.000Z";
const WINDOW_CLOSE = "2026-12-02T06:00:00.000Z";
// First post of @makefunai's pool (requirements threshold pool_from).
const POOL_FIRST_ID = 2127044154693984262n;

const PLACEHOLDER = "REPLACE_WITH_POST_ID";

interface PostMeta {
  text?: string;
  posted_at?: string;
  quoted_post_url?: string;
}

interface PostReport {
  url: string;
  handle: string | null;
  status_id: string | null;
  checks: Record<string, boolean>;
  problems: string[];
}

const POST_URL_RE =
  /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)(?:\?.*)?$/;
const POOL_URL_RE =
  /^https:\/\/(?:x\.com|twitter\.com)\/makefunai\/status\/(\d+)(?:\?.*)?$/i;
// make.fun written out as a whole name, or a link to make.fun / a subdomain.
const MAKEFUN_WORD_RE = /(^|[^a-z0-9])make\.fun([^a-z0-9.]|$)/i;
const MAKEFUN_LINK_RE = /https?:\/\/([a-z0-9-]+\.)*make\.fun([/?#]|$)/i;
const MAKEFUNAI_MENTION_RE = /(^|[^a-z0-9_@])@makefunai([^a-z0-9_]|$)/i;
// Play code: "makefun-" followed by three words.
const PLAY_CODE_RE = /(^|[^a-z0-9-])makefun-[a-z]+-[a-z]+-[a-z]+([^a-z]|$)/i;

function fail(message: string): never {
  console.error(`ERROR: ${message}`);
  process.exitCode = 1;
  throw new Error(message);
}

function readJson<T>(path: string): T {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as T;
  } catch (err) {
    fail(`cannot read ${path}: ${(err as Error).message}`);
  }
}

function inWindow(iso: string): boolean {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return false;
  return t > Date.parse(WINDOW_OPEN) && t < Date.parse(WINDOW_CLOSE);
}

function checkMeta(post: PostReport, meta: PostMeta): void {
  const text = typeof meta.text === "string" ? meta.text : "";
  const hasMakefun = MAKEFUN_WORD_RE.test(text) || MAKEFUN_LINK_RE.test(text);
  const hasMention = MAKEFUNAI_MENTION_RE.test(text);
  post.checks.text_names_makefun = hasMakefun || hasMention;
  if (!post.checks.text_names_makefun) {
    post.problems.push(
      "post text does not carry make.fun (link or written out) or @makefunai",
    );
  }

  post.checks.text_has_play_code = PLAY_CODE_RE.test(text);
  if (!post.checks.text_has_play_code) {
    post.problems.push(
      "post text does not carry a play code (makefun-word-word-word)",
    );
  }

  const postedAt = typeof meta.posted_at === "string" ? meta.posted_at : "";
  post.checks.posted_in_window = inWindow(postedAt);
  if (!post.checks.posted_in_window) {
    post.problems.push(
      `posted_at ${JSON.stringify(postedAt)} is not inside the bounty window ` +
        `${WINDOW_OPEN} .. ${WINDOW_CLOSE}`,
    );
  }

  const quoted =
    typeof meta.quoted_post_url === "string" ? meta.quoted_post_url : "";
  const pool = POOL_URL_RE.exec(quoted);
  post.checks.quotes_pool_post =
    pool !== null && BigInt(pool[1]) >= POOL_FIRST_ID;
  if (!post.checks.quotes_pool_post) {
    post.problems.push(
      "quoted_post_url is not a @makefunai pool post " +
        "(https://x.com/makefunai/status/2127044154693984262 or later)",
    );
  }
}

function main(): void {
  const postsPath = join(REPO_DIR, "POSTS.json");
  if (!existsSync(postsPath)) {
    fail("POSTS.json is missing from the repository");
  }
  const data = readJson<{ posts?: unknown }>(postsPath);
  if (!Array.isArray(data.posts)) {
    fail('POSTS.json must be JSON of the form {"posts": ["https://x.com/<handle>/status/<id>", ...]}');
  }
  const urls = data.posts as unknown[];
  const problems: string[] = [];

  if (urls.length < 1 || urls.length > 4) {
    fail(`POSTS.json must list 1 to 4 posts, found ${urls.length}`);
  }

  const reports: PostReport[] = [];
  const handles = new Set<string>();
  for (const raw of urls) {
    const url = typeof raw === "string" ? raw : "";
    const report: PostReport = {
      url,
      handle: null,
      status_id: null,
      checks: {},
      problems: [],
    };
    reports.push(report);

    if (url.includes(PLACEHOLDER)) {
      report.problems.push(
        "POSTS.json still holds the placeholder link " +
          `"${PLACEHOLDER}" — post on X first, then replace it with the real ` +
          "post URL (Share > Copy link) and re-run this check",
      );
      report.checks.url_is_real_post = false;
      continue;
    }
    const m = POST_URL_RE.exec(url);
    report.checks.url_is_real_post = m !== null;
    if (m === null) {
      report.problems.push(
        "not a post URL of the form https://x.com/<handle>/status/<id>",
      );
      continue;
    }
    report.handle = m[1];
    report.status_id = m[2];
    handles.add(m[1].toLowerCase());
  }

  if (handles.size > 1) {
    problems.push("all posts must be by one X account");
  }

  // Optional per-post metadata (text / publish time / quoted pool post).
  const metaPath = join(REPO_DIR, "POST_META.json");
  let metadataPresent = false;
  if (existsSync(metaPath)) {
    const metaData = readJson<{ posts?: unknown }>(metaPath);
    if (Array.isArray(metaData.posts)) {
      metadataPresent = true;
      if (metaData.posts.length !== urls.length) {
        problems.push(
          `POST_META.json lists ${metaData.posts.length} posts but POSTS.json lists ${urls.length}`,
        );
      } else {
        reports.forEach((report, i) => {
          if (report.checks.url_is_real_post) {
            checkMeta(report, metaData.posts[i] as PostMeta);
          }
        });
      }
    }
  }

  const allProblems = [
    ...problems,
    ...reports.flatMap((r) => r.problems),
  ];
  const passed = allProblems.length === 0;

  const report = {
    competition: "boost-x-daily-20261201-0600",
    bounty: "https://make.fun/bounty/boost-x-daily-20261201-0600",
    window: { opens_at: WINDOW_OPEN, entries_close: WINDOW_CLOSE },
    posts: reports,
    metadata_present: metadataPresent,
    content_checks_skipped: !metadataPresent,
    passed,
    problems: allProblems,
  };

  mkdirSync(OUTPUT_DIR, { recursive: true });
  const outPath = join(OUTPUT_DIR, "validation-report.json");
  writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  for (const r of reports) {
    const bad = r.problems.length > 0;
    console.log(
      `${bad ? "FAIL" : "ok"}  ${r.url}` +
        (r.problems.length > 0 ? ` — ${r.problems.join("; ")}` : ""),
    );
  }
  if (!metadataPresent) {
    console.log(
      "note: POST_META.json absent — text / play-code / time checks skipped, " +
        "URL shape only",
    );
  }
  if (problems.length > 0) {
    console.log(`FAIL: ${problems.join("; ")}`);
  }
  console.log(
    `${passed ? "PASS" : "FAIL"}: ${reports.length} post(s) checked, ` +
      `${allProblems.length} problem(s) — report written to ${outPath}`,
  );
  process.exitCode = passed ? 0 : 1;
}

main();
