// X post validator for make.fun boost-x-daily-20261201-0600
// Node 22, standard library only, no network access.
// Validates POSTS.json against POST_META.json and writes validation-report.json.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

const WINDOW_START = Date.parse("2026-12-01T06:00:00.000Z");
const WINDOW_END = Date.parse("2026-12-02T06:00:00.000Z");
const MIN_QUOTED_ID = 2127044154693984262n;
const REQUIRED_QUOTED_HANDLE = "makefunai";

const POST_URL_RE =
  /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)$/;
const PLAY_CODE_RE = /\bmakefun-[a-z]+-[a-z]+-[a-z]+\b/;

interface PostMeta {
  posted_at: string;
  quoted_post_url: string;
  text: string;
}

interface ParsedPostUrl {
  handle: string;
  id: string;
}

function parsePostUrl(raw: string): ParsedPostUrl | null {
  const m = POST_URL_RE.exec(raw.trim());
  if (!m) return null;
  return { handle: m[1], id: m[2] };
}

function loadJson<T>(fileName: string): T {
  const raw = readFileSync(join(here, fileName), "utf8");
  return JSON.parse(raw) as T;
}

function hasMakefunMention(text: string): boolean {
  const lower = text.toLowerCase();
  return lower.includes("make.fun") || lower.includes("@makefunai");
}

function main(): number {
  const problems: string[] = [];

  let posts: string[] = [];
  let metas: PostMeta[] = [];

  try {
    posts = loadJson<{ posts: string[] }>("POSTS.json").posts ?? [];
  } catch (err) {
    problems.push(`POSTS.json could not be read: ${String(err)}`);
  }

  try {
    metas = loadJson<{ posts: PostMeta[] }>("POST_META.json").posts ?? [];
  } catch (err) {
    problems.push(`POST_META.json could not be read: ${String(err)}`);
  }

  if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
    problems.push(
      `post count must be between 1 and 4, got ${Array.isArray(posts) ? posts.length : "non-array"}`,
    );
  }

  if (Array.isArray(posts) && Array.isArray(metas) && posts.length !== metas.length) {
    problems.push(
      `POST_META.json has ${metas.length} entries but POSTS.json has ${posts.length}`,
    );
  }

  const handles: string[] = [];

  posts.forEach((url, i) => {
    const label = `post ${i + 1}`;
    const parsed = typeof url === "string" ? parsePostUrl(url) : null;
    if (!parsed) {
      problems.push(`${label}: URL does not match https://x.com/<handle>/status/<id>: ${url}`);
      return;
    }
    handles.push(parsed.handle.toLowerCase());

    const meta = metas[i];
    if (!meta) {
      problems.push(`${label}: missing metadata entry`);
      return;
    }

    const text = typeof meta.text === "string" ? meta.text : "";
    if (!hasMakefunMention(text)) {
      problems.push(`${label}: text must mention make.fun or @makefunai`);
    }
    if (!PLAY_CODE_RE.test(text)) {
      problems.push(`${label}: text must contain a play code like makefun-word-word-word`);
    }

    const postedAt = Date.parse(meta.posted_at ?? "");
    if (Number.isNaN(postedAt)) {
      problems.push(`${label}: posted_at is not a valid date: ${meta.posted_at}`);
    } else if (postedAt <= WINDOW_START || postedAt >= WINDOW_END) {
      problems.push(
        `${label}: posted_at ${meta.posted_at} is outside the window 2026-12-01T06:00:00.000Z..2026-12-02T06:00:00.000Z (exclusive)`,
      );
    }

    const quotedRaw = typeof meta.quoted_post_url === "string" ? meta.quoted_post_url : "";
    const quoted = parsePostUrl(quotedRaw);
    if (!quoted) {
      problems.push(`${label}: quoted_post_url is not a valid X post URL: ${quotedRaw}`);
    } else {
      if (quoted.handle.toLowerCase() !== REQUIRED_QUOTED_HANDLE) {
        problems.push(`${label}: quoted_post_url must be a @makefunai post, got @${quoted.handle}`);
      }
      if (BigInt(quoted.id) < MIN_QUOTED_ID) {
        problems.push(
          `${label}: quoted post id ${quoted.id} is below the minimum ${MIN_QUOTED_ID.toString()}`,
        );
      }
    }
  });

  const uniqueHandles = [...new Set(handles)];
  if (uniqueHandles.length > 1) {
    problems.push(`all posts must be from the same account, got: ${uniqueHandles.join(", ")}`);
  }

  const ok = problems.length === 0;
  const report = {
    ok,
    competition: "boost-x-daily-20261201-0600",
    window: {
      start: "2026-12-01T06:00:00.000Z",
      end: "2026-12-02T06:00:00.000Z",
      exclusive: true,
    },
    post_count: Array.isArray(posts) ? posts.length : 0,
    account: uniqueHandles.length === 1 ? uniqueHandles[0] : null,
    problems,
    checked_at: new Date().toISOString(),
  };

  const outDir = process.env.MAKEFUN_OUTPUT_DIR
    ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
    : join(here, "output");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "validation-report.json"), JSON.stringify(report, null, 2) + "\n", "utf8");

  if (ok) {
    console.log("PASS");
    return 0;
  }
  for (const p of problems) console.log(p);
  return 1;
}

process.exit(main());
