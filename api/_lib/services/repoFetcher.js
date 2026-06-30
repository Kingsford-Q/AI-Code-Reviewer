import AdmZip from "adm-zip";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Only /tmp is writable on Vercel's serverless filesystem.
export const STORAGE_ROOT = process.env.VERCEL
  ? path.join("/tmp", "storage")
  : path.join(__dirname, "..", "..", "storage");

if (!fs.existsSync(STORAGE_ROOT)) {
  fs.mkdirSync(STORAGE_ROOT, { recursive: true });
}

function parseGithubUrl(repoUrl) {
  const match = repoUrl
    .trim()
    .match(/github\.com[/:]([^/]+)\/([^/]+?)(\.git)?\/?$/);
  if (!match) {
    throw new Error("Only GitHub repository URLs are supported (e.g. https://github.com/owner/repo)");
  }
  return { owner: match[1], repo: match[2] };
}

// Downloads the repo as a zip via GitHub's API instead of shelling out to
// `git clone` — the `git` binary isn't available in Vercel's serverless
// runtime, but plain HTTPS works anywhere. "zipball" with no ref resolves
// to the repo's default branch.
export async function cloneRepo(repoUrl, repoId) {
  const { owner, repo } = parseGithubUrl(repoUrl);
  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/zipball`, {
    headers: { "User-Agent": "ai-code-reviewer" },
  });
  if (!response.ok) {
    throw new Error(`Failed to download repository from GitHub (${response.status} ${response.statusText})`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());

  const localPath = path.join(STORAGE_ROOT, repoId);
  const zip = new AdmZip(buffer);
  const rootEntry = zip.getEntries()[0]?.entryName.split("/")[0];
  zip.extractAllTo(localPath, true);

  // GitHub zips wrap all contents in a single "{owner}-{repo}-{sha}/" folder;
  // flatten it so file paths line up with a normal repo checkout.
  if (rootEntry) {
    const wrappedPath = path.join(localPath, rootEntry);
    if (fs.existsSync(wrappedPath)) {
      for (const item of fs.readdirSync(wrappedPath)) {
        fs.renameSync(path.join(wrappedPath, item), path.join(localPath, item));
      }
      fs.rmdirSync(wrappedPath);
    }
  }

  return localPath;
}

export function extractZip(zipFilePath, repoId) {
  const localPath = path.join(STORAGE_ROOT, repoId);
  const zip = new AdmZip(zipFilePath);
  zip.extractAllTo(localPath, true);
  return localPath;
}
