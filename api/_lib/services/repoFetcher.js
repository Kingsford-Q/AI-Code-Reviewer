import simpleGit from "simple-git";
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

export async function cloneRepo(repoUrl, repoId) {
  const localPath = path.join(STORAGE_ROOT, repoId);
  await simpleGit().clone(repoUrl, localPath, ["--depth", "1"]);
  return localPath;
}

export function extractZip(zipFilePath, repoId) {
  const localPath = path.join(STORAGE_ROOT, repoId);
  const zip = new AdmZip(zipFilePath);
  zip.extractAllTo(localPath, true);
  return localPath;
}
