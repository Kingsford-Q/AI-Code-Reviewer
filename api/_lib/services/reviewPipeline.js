import { v4 as uuid } from "uuid";
import { db } from "../db/index.js";
import { collectSourceFiles } from "./fileParser.js";
import { analyzeFile } from "./staticAnalysis.js";
import { reviewFile, buildRepoSummary } from "./aiReview.js";
import { mapWithConcurrency } from "../utils/concurrency.js";

const AI_REVIEW_CONCURRENCY = 5;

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

    // Static analysis is synchronous/cheap; the AI call per file is the slow part
    // (network round-trip to the LLM). Running it sequentially across files made
    // total pipeline time scale linearly with file count (N files * LLM latency).
    // A bounded worker pool lets independent files review concurrently instead.
    const perFileResults = await mapWithConcurrency(files, AI_REVIEW_CONCURRENCY, async (file) => {
      const issues = analyzeFile(file);
      // Clean files have nothing for the AI to explain — skip the call
      // entirely instead of paying for/waiting on a "no issues" response.
      if (issues.length === 0) {
        return { file, issues, explanation: null };
      }
      const aiResult = await reviewFile(file, issues);
      issues.forEach((issue, index) => {
        issue.ai_explanation = aiResult.issue_explanations[index] ?? null;
      });
      return { file, issues, explanation: aiResult.explanation };
    });

    const allIssues = perFileResults.flatMap((result) => result.issues);
    const fileReviews = perFileResults
      .filter((result) => result.issues.length > 0)
      .map(({ file, explanation }) => ({ file, explanation }));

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

    const summary =
      fileReviews.length > 0
        ? buildRepoSummary(files.length, allIssues) +
          "\n\n" +
          fileReviews.map((fr) => `${fr.file.relativePath}: ${fr.explanation}`).join("\n")
        : buildRepoSummary(files.length, allIssues);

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
