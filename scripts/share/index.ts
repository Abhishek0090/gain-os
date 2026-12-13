/**
 * Packs GainOS into copy-paste setup scripts in gainos-share/ (ignored by git):
 *   gainos-setup.mjs / .sh / .ps1   one file with the whole project, for a new machine
 *   gainos-update.mjs               applies this version onto an existing copy
 *   parts/                          the Node script split into paste-sized pieces
 *   HOW-TO-SETUP.md                 instructions with the real file names and sizes
 * Run: npm run share
 *
 * The packing engine in ./pack is adapted from Code Hub's Project to Script tool.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { classify, isSkippedDir } from "./pack/filters";
import { generateScripts, loadFiles } from "./pack/generate";
import type { GeneratedScript, SourceFile } from "./pack/types";

const ROOT = process.cwd();
const NAME = "gainos";
const OUT_DIR = `${NAME}-share`;
const OUT = join(ROOT, OUT_DIR);
const PART_BYTES = 90 * 1024;

/**
 * Never packed, on top of .gitignore and the secret-file filter:
 * the output folder itself and machine-local tool settings.
 */
const EXTRA_SKIP = [OUT_DIR, ".claude"];

/** Earlier names of this project, so the update script recognises copies made under them. */
const EARLIER_NAMES: string[] = [];
/** Files earlier versions shipped and this one doesn't. The update script deletes them if present. */
const OBSOLETE: string[] = [];

/** Walks the repo like the Project to Script page reads a picked folder. */
function readProject(dir: string): { files: SourceFile[]; emptyDirs: string[] } {
  const files: SourceFile[] = [];
  const emptyDirs: string[] = [];
  const walk = (abs: string) => {
    const entries = readdirSync(abs, { withFileTypes: true });
    const rel = relative(dir, abs).split("\\").join("/");
    if (rel && !entries.length) emptyDirs.push(rel);
    for (const e of entries) {
      const p = join(abs, e.name);
      const r = relative(dir, p).split("\\").join("/");
      if (e.isDirectory()) {
        if (!isSkippedDir(r) && !EXTRA_SKIP.includes(r)) walk(p);
      } else if (e.isFile()) {
        const st = statSync(p);
        files.push({ path: r, size: st.size, mtime: st.mtimeMs, read: async () => new Uint8Array(readFileSync(p)) });
      }
    }
  };
  walk(dir);
  return { files, emptyDirs };
}

const kb = (s: GeneratedScript) => `${Math.round(s.content.length / 1024)} KB`;

async function main() {
  const { files, emptyDirs } = readProject(ROOT);
  const classified = await classify(files, true);
  const included = classified.filter((c) => !c.reason).map((c) => c.file);
  const leftOut = classified.filter((c) => c.reason === "secret").map((c) => c.file.path);
  const packed = await loadFiles(included);

  // Belt and braces: the secret filter already drops .env files, but refuse to write scripts if one slipped through.
  const leaked = packed.filter((f) => /(^|\/)\.env(\.(?!example$)[^/]+)?$/.test(f.path));
  if (leaked.length) throw new Error(`Refusing to pack secret files: ${leaked.map((f) => f.path).join(", ")}`);

  const base = { name: NAME, files: packed, emptyDirs, leftOut };
  const nextSteps = [
    "copy .env.example to .env and fill in DATABASE_URL and AUTH_SECRET",
    "npm ci",
    "npm run db:deploy",
    "npm run db:seed",
    "npm run dev",
  ];
  const single = await generateScripts({ ...base, formats: ["node", "bash", "powershell"], partBytes: null, nextSteps });
  const parts = await generateScripts({ ...base, formats: ["node"], partBytes: PART_BYTES, nextSteps });
  const [update] = await generateScripts({
    ...base,
    formats: ["node"],
    partBytes: null,
    update: { projectNames: [NAME, ...EARLIER_NAMES], obsolete: OBSOLETE },
    nextSteps: ["npm run db:deploy", "npm run dev"],
  });

  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(join(OUT, "parts"), { recursive: true });
  for (const s of [...single, update]) writeFileSync(join(OUT, s.fileName), s.content);
  for (const s of parts) writeFileSync(join(OUT, "parts", s.fileName), s.content);

  const node = single.find((s) => s.format === "node")!;
  const bash = single.find((s) => s.format === "bash")!;
  const ps = single.find((s) => s.format === "powershell")!;
  const date = new Date().toISOString().slice(0, 10);

  const howTo = `# GainOS - set up or update on another machine

GainOS is a weight-gain and fitness tracker: targets, food diary with an Indian food database, weight trend,
workouts, food budget, food journal and (later) an AI coach. How the code is organised is in \`README.md\`
(included in these scripts).

These scripts contain the whole project (${packed.length} files, compressed). Generated ${date} with \`npm run share\`.
Each one checks every file with SHA-256 after writing it.

Not included: \`node_modules\`, \`.next\`, \`.git\`, the generated Prisma client and anything in \`.gitignore\`.${
    leftOut.length ? ` Also left out on purpose (secrets, never shared): ${leftOut.map((p) => `\`${p}\``).join(", ")}.` : ""
  }

## What you need

- Node.js 20.9 or newer (\`node -v\`)
- A PostgreSQL database. Any of these works:
  - Local, no Docker: \`npx prisma dev -n gainos --detach\` after \`npm ci\`, then \`npx prisma dev ls\` for the URL
  - Your own Postgres, or a hosted one (Neon, Supabase, Railway, RDS)

## New machine (${kb(node)})

1. Create an empty folder (e.g. \`gainos\`) and copy \`${node.fileName}\` into it.
2. In a terminal in that folder:

\`\`\`bash
node ${node.fileName}
npm ci
\`\`\`

3. Copy \`.env.example\` to \`.env\` and fill it in (see below).
4. Create the tables, add the food and exercise catalogue plus a demo account, and start:

\`\`\`bash
npm run db:deploy
npm run db:seed
npm run dev
\`\`\`

Then open http://localhost:3000. Demo login: \`demo@gainos.app\` / \`GainOS-demo-2026\` (change it with
\`DEMO_PASSWORD\` before seeding anything people can reach).

### .env

| Variable | Needed | What it is |
| --- | --- | --- |
| \`DATABASE_URL\` | Yes | PostgreSQL connection string |
| \`AUTH_SECRET\` | Yes | 32+ random characters; signs sessions. Make one: \`npx auth secret\` or \`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"\` |
| \`AUTH_TRUST_HOST\` | Local / self-hosted | \`true\` when not on Vercel |
| \`DATABASE_POOL_MAX\` | Local \`prisma dev\` only | \`1\`: that server accepts one connection at a time |
| \`SHADOW_DATABASE_URL\` | Local \`prisma dev\` only | Only for \`npm run db:migrate\` while developing |
| \`OPENAI_API_KEY\` | For the AI Coach | Never shared in these scripts |
| \`OPENAI_MODEL\`, \`AI_RATE_LIMIT_PER_HOUR\` | Optional | Coach model and hourly limit |

Never commit \`.env\` or paste it into a chat. Each machine gets its own.

No Node yet? Use \`${bash.fileName}\` (${kb(bash)}, macOS / Linux / Git Bash: \`bash ${bash.fileName}\`) or
\`${ps.fileName}\` (${kb(ps)}, Windows: \`powershell -ExecutionPolicy Bypass -File .\\${ps.fileName}\`) to get the files,
then install Node to run the app.

## Update an existing copy (${kb(update)})

Use \`${update.fileName}\` inside a copy that already runs. If the copy is a git repo, commit first so you can review
the diff.

1. Copy \`${update.fileName}\` into the project folder (the one with \`package.json\`).
2. Preview, then apply, then bring the database up to date:

\`\`\`bash
node ${update.fileName} --dry-run
node ${update.fileName}
npm run db:deploy
npm run dev
\`\`\`

It overwrites project files with this version (local edits to those files are replaced), deletes files this
version no longer uses (only project files; add \`--keep\` to keep them), and runs \`npm install\` when packages
changed (\`--no-install\` to skip). \`.env\` and your data are left alone. \`db:deploy\` applies any new migrations
and never deletes data.

## ${parts.length} smaller parts (easier to paste into a chat or an editor)

| Part | Size | Contains |
| --- | --- | --- |
${parts.map((s) => `| \`parts/${s.fileName}\` | ${kb(s)} | ${s.fileCount} files |`).join("\n")}

For each part: paste it into a new file with exactly the same name in the project folder, then run it, e.g.
\`node ${parts[0].fileName}\`. Parts can run in any order, but run all ${parts.length}. Then continue with \`npm ci\` above.

## Troubleshooting

- \`This script is damaged\`: the paste was cut off. Copy that file again in full.
- \`The datasource.url property is required\`: \`.env\` is missing or has no \`DATABASE_URL\`.
- \`ConnectionClosed\` with the local \`prisma dev\` database: add \`DATABASE_POOL_MAX=1\` to \`.env\`.
- \`npm ci\` fails: delete \`node_modules\` and try again, or use \`npm install\`.

Delete the setup files from the project folder afterwards. This \`${OUT_DIR}\` folder is ignored by git.
`;
  writeFileSync(join(OUT, "HOW-TO-SETUP.md"), howTo);

  console.log(`${packed.length} files packed into ${OUT_DIR}/`);
  for (const s of [...single, update]) console.log(`  ${s.fileName.padEnd(28)} ${kb(s)}`);
  for (const s of parts) console.log(`  parts/${s.fileName.padEnd(22)} ${kb(s)} (${s.fileCount} files)`);
  if (leftOut.length) console.log(`Left out (secrets): ${leftOut.join(", ")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
