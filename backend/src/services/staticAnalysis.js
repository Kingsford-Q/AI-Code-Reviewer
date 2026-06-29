const JS_LIKE = new Set([".js", ".jsx", ".ts", ".tsx"]);

function makeIssue(filePath, severity, message, suggestion) {
  return { file_path: filePath, severity, message, suggestion };
}

function findUnusedVariables(file) {
  const issues = [];
  const declRegex = /\b(?:const|let|var)\s+([a-zA-Z_$][\w$]*)\s*=/g;
  let match;
  while ((match = declRegex.exec(file.content)) !== null) {
    const name = match[1];
    if (name === "_" || name.startsWith("_")) continue;
    const usageRegex = new RegExp(`\\b${name}\\b`, "g");
    const usageCount = (file.content.match(usageRegex) || []).length;
    if (usageCount <= 1) {
      issues.push(
        makeIssue(
          file.relativePath,
          "low",
          `Variable "${name}" is declared but never used.`,
          `Remove the unused variable "${name}" or use it.`
        )
      );
    }
  }
  return issues;
}

function findBadNaming(file) {
  const issues = [];
  const fnRegex = /\bfunction\s+([a-zA-Z_$][\w$]*)\s*\(/g;
  let match;
  while ((match = fnRegex.exec(file.content)) !== null) {
    const name = match[1];
    if (name.length <= 2 || /^[A-Z]/.test(name)) {
      issues.push(
        makeIssue(
          file.relativePath,
          "low",
          `Function name "${name}" is not descriptive or doesn't follow camelCase.`,
          `Rename "${name}" to a descriptive camelCase name.`
        )
      );
    }
  }
  return issues;
}

function findCodeDuplication(file) {
  const issues = [];
  const lines = file.content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 25 && !line.startsWith("//") && !line.startsWith("*"));
  const seen = new Map();
  for (const line of lines) {
    seen.set(line, (seen.get(line) || 0) + 1);
  }
  for (const [line, count] of seen) {
    if (count >= 3) {
      issues.push(
        makeIssue(
          file.relativePath,
          "medium",
          `Line repeated ${count} times: "${line.slice(0, 60)}${line.length > 60 ? "..." : ""}"`,
          "Extract the repeated logic into a shared function or constant."
        )
      );
    }
  }
  return issues;
}

const INSECURE_PATTERNS = [
  {
    regex: /\beval\s*\(/,
    message: "Use of eval() can execute arbitrary code and is a security risk.",
    suggestion: "Avoid eval(); use safer alternatives like JSON.parse or a dedicated parser.",
    severity: "high",
  },
  {
    regex: /\.innerHTML\s*=/,
    message: "Direct assignment to innerHTML can lead to XSS vulnerabilities.",
    suggestion: "Use textContent or a sanitizer/templating library that escapes HTML.",
    severity: "high",
  },
  {
    regex: /(SELECT|INSERT|UPDATE|DELETE)[^`'"]*['"`]\s*\+/i,
    message: "SQL query appears to be built via string concatenation, risking SQL injection.",
    suggestion: "Use parameterized queries or a query builder instead of string concatenation.",
    severity: "high",
  },
  {
    regex: /(api[_-]?key|secret|password|token)\s*[:=]\s*['"][^'"]{6,}['"]/i,
    message: "Possible hardcoded credential or secret.",
    suggestion: "Move secrets to environment variables and never commit them to source control.",
    severity: "high",
  },
  {
    regex: /child_process|exec\s*\(/,
    message: "Use of child_process/exec can allow command injection if input is not sanitized.",
    suggestion: "Validate and sanitize all inputs, or use safer APIs like execFile with fixed arguments.",
    severity: "medium",
  },
];

function findInsecurePatterns(file) {
  const issues = [];
  for (const pattern of INSECURE_PATTERNS) {
    if (pattern.regex.test(file.content)) {
      issues.push(makeIssue(file.relativePath, pattern.severity, pattern.message, pattern.suggestion));
    }
  }
  return issues;
}

function findAntiPatterns(file) {
  const issues = [];
  if (/[^=!<>]==[^=]/.test(file.content)) {
    issues.push(
      makeIssue(
        file.relativePath,
        "low",
        "Loose equality (==) used instead of strict equality (===).",
        "Prefer === and !== to avoid type coercion bugs."
      )
    );
  }
  if (/\bvar\s+/.test(file.content)) {
    issues.push(
      makeIssue(
        file.relativePath,
        "low",
        "Use of var instead of let/const.",
        "Prefer let or const for block-scoped, predictable variable lifetime."
      )
    );
  }
  const nestedCallbackDepth = (file.content.match(/function\s*\([^)]*\)\s*{[^{}]*function\s*\(/g) || []).length;
  if (nestedCallbackDepth > 0) {
    issues.push(
      makeIssue(
        file.relativePath,
        "medium",
        "Deeply nested callbacks detected (callback hell).",
        "Refactor using async/await or Promises to flatten control flow."
      )
    );
  }
  return issues;
}

function findPythonIssues(file) {
  const issues = [];
  if (/\bexcept\s*:/.test(file.content)) {
    issues.push(
      makeIssue(
        file.relativePath,
        "medium",
        "Bare except clause catches all exceptions, hiding real errors.",
        "Catch specific exception types instead of a bare except."
      )
    );
  }
  if (/\bexec\s*\(/.test(file.content)) {
    issues.push(
      makeIssue(
        file.relativePath,
        "high",
        "Use of exec() can execute arbitrary code and is a security risk.",
        "Avoid exec(); use safer alternatives appropriate to the task."
      )
    );
  }
  return issues;
}

export function analyzeFile(file) {
  const issues = [...findInsecurePatterns(file)];
  if (JS_LIKE.has(file.extension)) {
    issues.push(
      ...findUnusedVariables(file),
      ...findBadNaming(file),
      ...findCodeDuplication(file),
      ...findAntiPatterns(file)
    );
  } else if (file.extension === ".py") {
    issues.push(...findPythonIssues(file), ...findCodeDuplication(file));
  }
  return issues;
}

export function analyzeFiles(files) {
  return files.flatMap((file) => analyzeFile(file));
}
