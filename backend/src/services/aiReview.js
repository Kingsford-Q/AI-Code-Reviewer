const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";
const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

function buildPrompt(file, issues) {
  const issueList = issues
    .map((issue) => `- [${issue.severity}] ${issue.message}`)
    .join("\n") || "- No static analysis issues found.";

  return `You are a senior software engineer reviewing code like a thoughtful, encouraging mentor.

File: ${file.relativePath}

Static analysis found these issues:
${issueList}

Code:
\`\`\`
${file.content.slice(0, 6000)}
\`\`\`

Respond ONLY with strict JSON, no markdown fences, matching this shape:
{
  "explanation": "<2-4 sentence plain-language summary of the file's code quality>",
  "issue_explanations": ["<one short explanation per static issue, same order, plain language>"]
}`;
}

async function callGemini(prompt, apiKey) {
  const response = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2 },
    }),
  });
  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.status} ${await response.text()}`);
  }
  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
}

async function callOpenAI(prompt, apiKey) {
  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status} ${await response.text()}`);
  }
  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? "";
}

function parseModelJson(rawText) {
  const cleaned = rawText.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

function heuristicFallback(file, issues) {
  const highCount = issues.filter((issue) => issue.severity === "high").length;
  const explanation = issues.length
    ? `Found ${issues.length} static issue(s) in ${file.relativePath}${
        highCount ? `, including ${highCount} high-severity issue(s) that should be addressed first.` : "."
      }`
    : `No static analysis issues were found in ${file.relativePath}.`;
  return {
    explanation,
    issue_explanations: issues.map((issue) => issue.message),
  };
}

export async function reviewFile(file, issues) {
  const provider = process.env.AI_PROVIDER || "gemini";
  const apiKey = provider === "openai" ? process.env.OPENAI_API_KEY : process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return heuristicFallback(file, issues);
  }

  const prompt = buildPrompt(file, issues);
  try {
    const rawText = provider === "openai" ? await callOpenAI(prompt, apiKey) : await callGemini(prompt, apiKey);
    const parsed = parseModelJson(rawText);
    if (parsed && typeof parsed.explanation === "string") {
      return {
        explanation: parsed.explanation,
        issue_explanations: Array.isArray(parsed.issue_explanations)
          ? parsed.issue_explanations
          : issues.map((issue) => issue.message),
      };
    }
    return heuristicFallback(file, issues);
  } catch (error) {
    console.error(`AI review failed for ${file.relativePath}:`, error.message);
    return heuristicFallback(file, issues);
  }
}

export function buildRepoSummary(fileReviews, totalIssues) {
  const severityCounts = totalIssues.reduce(
    (counts, issue) => {
      counts[issue.severity] = (counts[issue.severity] || 0) + 1;
      return counts;
    },
    { low: 0, medium: 0, high: 0 }
  );
  return `Reviewed ${fileReviews.length} file(s) and found ${totalIssues.length} issue(s) ` +
    `(${severityCounts.high} high, ${severityCounts.medium} medium, ${severityCounts.low} low severity).`;
}
