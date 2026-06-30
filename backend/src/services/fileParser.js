import fs from "node:fs";
import path from "node:path";

// Maps file extension -> a normalized language id used by staticAnalysis.js
// to pick which checks apply. Add an extension here to start scanning that
// language; it automatically gets the universal checks (insecure patterns,
// duplication, debug statements, long files) even with no language-specific
// rules below.
export const LANGUAGE_BY_EXTENSION = {
  ".js": "javascript",
  ".jsx": "javascript",
  ".mjs": "javascript",
  ".cjs": "javascript",
  ".ts": "typescript",
  ".tsx": "typescript",
  ".py": "python",
  ".java": "java",
  ".kt": "kotlin",
  ".kts": "kotlin",
  ".cs": "csharp",
  ".go": "go",
  ".rb": "ruby",
  ".php": "php",
  ".c": "c",
  ".h": "c",
  ".cpp": "cpp",
  ".cc": "cpp",
  ".cxx": "cpp",
  ".hpp": "cpp",
  ".swift": "swift",
  ".rs": "rust",
  ".scala": "scala",
  ".m": "objectivec",
  ".mm": "objectivec",
  ".dart": "dart",
};

const SUPPORTED_EXTENSIONS = new Set(Object.keys(LANGUAGE_BY_EXTENSION));

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "out",
  "bin",
  "obj",
  "target",
  "venv",
  ".venv",
  "__pycache__",
  ".next",
  ".gradle",
  ".idea",
  "vendor",
  "Pods",
  "DerivedData",
  ".dart_tool",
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
  return absolutePaths.map((absolutePath) => {
    const extension = path.extname(absolutePath);
    return {
      absolutePath,
      relativePath: path.relative(rootDir, absolutePath).split(path.sep).join("/"),
      extension,
      language: LANGUAGE_BY_EXTENSION[extension] ?? null,
      content: fs.readFileSync(absolutePath, "utf-8"),
    };
  });
}
