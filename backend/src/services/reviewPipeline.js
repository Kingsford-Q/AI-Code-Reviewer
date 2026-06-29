import { v4 as uuid } from "uuid";
import { db } from "../db/index.js";
import { collectSourceFiles } from "./fileParser.js";
import { analyzeFile } from "./staticAnalysis.js";
import { reviewFile, buildRepoSummary } from "./aiReview.js";

function groupByFile(issues) {
  const map = new Map();
  for (const issue of issues) {
    if (!map.has(issue.file_path)) map.set(issue.file_path, []);
    map.get(issue.file_path).push(issue);
  }
  return map;
}

export async function runReviewPipeline(repoId, localPath) {
  const setStatus = db.prepare("UPDATE repositories SET status = ?, error = ? WHERE id = ?");
  try {
    const files = collectSourceFiles(localPath);
    const allIssues = [];
    const fileReviews = [];

    for (const file of files) {
      const issues = analyzeFile(file);
      const aiResult = await reviewFile(file, issues);
      issues.forEach((issue, index) => {
        issue.ai_explanation = aiResult.issue_explanations[index] ?? null;
      });
      allIssues.push(...issues);
      fileReviews.push({ file, explanation: aiResult.explanation });
    }

    const insertIssue = db.prepare(`
      INSERT INTO issues (id, repo_id, file_path, severity, message, suggestion, ai_explanation)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    db.exec("BEGIN");
    try {
      for (const issue of allIssues) {
        insertIssue.run(
          uuid(),
          repoId,
          issue.file_path,
          issue.severity,
          issue.message,
          issue.suggestion,
          issue.ai_explanation
        );
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    const summary = buildRepoSummary(fileReviews, allIssues) +
      "\n\n" +
      fileReviews.map((fr) => `${fr.file.relativePath}: ${fr.explanation}`).join("\n");

    db.prepare("INSERT INTO reviews (id, repo_id, summary) VALUES (?, ?, ?)").run(uuid(), repoId, summary);
    setStatus.run("completed", null, repoId);
  } catch (error) {
    console.error(`Review pipeline failed for repo ${repoId}:`, error);
    setStatus.run("failed", error.message, repoId);
  }
}

export function groupIssuesByFile(issues) {
  return Array.from(groupByFile(issues).entries()).map(([file_path, fileIssues]) => ({
    file_path,
    issues: fileIssues,
  }));
}
