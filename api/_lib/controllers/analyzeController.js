import { v4 as uuid } from "uuid";
import { db } from "../db/index.js";
import { cloneRepo, extractZip } from "../services/repoFetcher.js";
import { runReviewPipeline } from "../services/reviewPipeline.js";

export async function analyzeRepo(req, res) {
  const { repo_url } = req.body;
  if (!repo_url) {
    return res.status(400).json({ error: "repo_url is required" });
  }

  const repoId = uuid();
  try {
    db.prepare("INSERT INTO repositories (id, repo_url, local_path, status) VALUES (?, ?, ?, ?)").run(
      repoId,
      repo_url,
      "",
      "cloning"
    );

    const localPath = await cloneRepo(repo_url, repoId);
    db.prepare("UPDATE repositories SET local_path = ?, status = ? WHERE id = ?").run(
      localPath,
      "processing",
      repoId
    );

    res.status(202).json({ analysis_id: repoId, status: "processing" });

    runReviewPipeline(repoId, localPath);
  } catch (error) {
    console.error("Failed to start analysis:", error);
    db.prepare("UPDATE repositories SET status = ?, error = ? WHERE id = ?").run(
      "failed",
      error.message,
      repoId
    );
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to clone or start analysis", details: error.message });
    }
  }
}

export async function uploadRepo(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: "A ZIP file upload is required" });
  }

  const repoId = uuid();
  try {
    db.prepare("INSERT INTO repositories (id, repo_url, local_path, status) VALUES (?, ?, ?, ?)").run(
      repoId,
      null,
      "",
      "extracting"
    );

    const localPath = extractZip(req.file.path, repoId);
    db.prepare("UPDATE repositories SET local_path = ?, status = ? WHERE id = ?").run(
      localPath,
      "processing",
      repoId
    );

    res.status(202).json({ analysis_id: repoId, status: "processing" });

    runReviewPipeline(repoId, localPath);
  } catch (error) {
    console.error("Failed to start analysis:", error);
    db.prepare("UPDATE repositories SET status = ?, error = ? WHERE id = ?").run(
      "failed",
      error.message,
      repoId
    );
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to extract or start analysis", details: error.message });
    }
  }
}
