import { execSync } from "child_process";
import { existsSync, mkdirSync, renameSync, rmSync } from "fs";
import path from "path";

const root = process.cwd();
const backupDir = path.join(root, ".pages-backup");
const targets = [
  { src: path.join(root, "src", "app", "api"), dest: path.join(backupDir, "api") },
  {
    src: path.join(root, "src", "app", "uploads"),
    dest: path.join(backupDir, "uploads"),
  },
];

mkdirSync(backupDir, { recursive: true });

try {
  for (const t of targets) {
    if (existsSync(t.src)) {
      renameSync(t.src, t.dest);
    }
  }

  rmSync(path.join(root, ".next"), { recursive: true, force: true });

  execSync("npx next build", {
    stdio: "inherit",
    env: {
      ...process.env,
      STATIC_EXPORT: "true",
      NEXT_PUBLIC_DEMO_MODE: "true",
      NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH ?? "/TaBarato",
    },
  });
} finally {
  for (const t of targets) {
    if (existsSync(t.dest) && !existsSync(t.src)) {
      renameSync(t.dest, t.src);
    }
  }
  rmSync(backupDir, { recursive: true, force: true });
}
