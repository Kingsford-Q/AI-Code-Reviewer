import { db } from "../db/index.js";

export function getReview(req, res) {
  const { id } = req.params;

  const repo = db.prepare("SELECT * FROM repositories WHERE id = ?").get(id);
  if (!repo) {
    return res.status(404).json({ error: "Analysis not found" });
  }

  const review = db.prepare("SELECT * FROM reviews WHERE repo_id = ? ORDER BY created_at DESC LIMIT 1").get(id);
  const issues = db.prepare("SELECT * FROM issues WHERE repo_id = ? ORDER BY file_path, severity").all(id);

  res.json({
    analysis_id: repo.id,
    status: repo.status,
    error: repo.error,
    repo_url: repo.repo_url,
    summary: review?.summary ?? null,
    issues,
  });
}
