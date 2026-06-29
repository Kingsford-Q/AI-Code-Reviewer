import fs from "node:fs";
import path from "node:path";

const SUPPORTED_EXTENSIONS = new Set([".js", ".jsx", ".ts", ".tsx", ".py"]);
const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "venv",
  ".venv",
  "__pycache__",
  ".next",
]);
const MAX_FILE_BYTES = 200_000;

function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") && entry.name !== ".env") continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      walk(fullPath, files);
    } else if (SUPPORTED_EXTENSIONS.has(path.extname(entry.name))) {
      const stat = fs.statSync(fullPath);
      if (stat.size <= MAX_FILE_BYTES) {
        files.push(fullPath);
      }
    }
  }
  return files;
}

export function collectSourceFiles(rootDir) {
  const absolutePaths = walk(rootDir, []);
  return absolutePaths.map((absolutePath) => ({
    absolutePath,
    relativePath: path.relative(rootDir, absolutePath).split(path.sep).join("/"),
    extension: path.extname(absolutePath),
    content: fs.readFileSync(absolutePath, "utf-8"),
  }));
}
