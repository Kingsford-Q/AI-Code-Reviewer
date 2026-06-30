const JS_LANGUAGES = new Set(["javascript", "typescript"]);

function makeIssue(filePath, severity, message, suggestion) {
  return { file_path: filePath, severity, message, suggestion };
}

// ---------- Universal checks (run for every supported language) ----------

const INSECURE_PATTERNS = [
  {
    regex: /\beval\s*\(/,
    message: "Use of eval()/exec() on dynamic input can execute arbitrary code and is a security risk.",
    suggestion: "Avoid eval(); use a safer, structured alternative (e.g. JSON.parse, a dedicated parser).",
    severity: "high",
  },
  {
    regex: /\.innerHTML\s*=/,
    message: "Direct assignment to innerHTML can lead to XSS vulnerabilities.",
    suggestion: "Use textContent or a sanitizer/templating library that escapes HTML.",
    severity: "high",
  },
  {
    // Matches a quoted string (single/double/backtick) containing a SQL
    // keyword, immediately followed by string concatenation. Tracks the
    // opening quote via backreference so a SQL value's own inner quotes
    // (e.g. `"...WHERE name = '" + userInput + "'"`) don't break the match.
    regex: /(['"`])(?:(?!\1)[\s\S])*?\b(?:SELECT|INSERT|UPDATE|DELETE)\b(?:(?!\1)[\s\S])*?\1\s*\+/i,
    message: "SQL query appears to be built via string concatenation, risking SQL injection.",
    suggestion: "Use parameterized queries / prepared statements instead of string concatenation.",
    severity: "high",
  },
  {
    regex: /(api[_-]?key|secret|password|token)\s*[:=]\s*['"][^'"]{6,}['"]/i,
    message: "Possible hardcoded credential or secret.",
    suggestion: "Move secrets to environment variables / a secrets manager and never commit them to source control.",
    severity: "high",
  },
  {
    regex: /child_process|exec\s*\(/,
    message: "Use of an exec-style call can allow command injection if input is not sanitized.",
    suggestion: "Validate and sanitize all inputs, or use an API that avoids shell interpretation (e.g. execFile with fixed arguments).",
    severity: "medium",
  },
  {
    regex: /Runtime\.getRuntime\(\)\.exec|ProcessBuilder|Process\.Start|exec\.Command|subprocess\.(Popen|call|run)|os\.system\s*\(/,
    message: "Code spawns an external process, which can allow command injection if input is not sanitized.",
    suggestion: "Validate/sanitize all inputs used to build the command, and prefer APIs that avoid shell interpretation.",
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

function findCodeDuplication(file) {
  const issues = [];
  const lines = file.content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 25 && !line.startsWith("//") && !line.startsWith("*") && !line.startsWith("#"));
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

const MAX_FILE_LINES = 500;

function findLongFile(file) {
  const lineCount = file.content.split("\n").length;
  if (lineCount <= MAX_FILE_LINES) return [];
  return [
    makeIssue(
      file.relativePath,
      "medium",
      `File is very long (${lineCount} lines).`,
      "Consider splitting this file into smaller, more focused modules."
    ),
  ];
}

// One debug-output convention per language family; only the first match per
// file is reported so a chatty file doesn't drown out other issues.
const DEBUG_STATEMENT_PATTERNS = [
  { languages: ["javascript", "typescript"], regex: /console\.(log|debug)\s*\(/, tool: "console.log" },
  { languages: ["python"], regex: /\bprint\s*\(/, tool: "print()" },
  { languages: ["java", "kotlin"], regex: /System\.out\.println\s*\(/, tool: "System.out.println" },
  { languages: ["csharp"], regex: /Console\.WriteLine\s*\(/, tool: "Console.WriteLine" },
  { languages: ["go"], regex: /fmt\.(Println|Printf|Print)\s*\(/, tool: "fmt.Println" },
  { languages: ["ruby"], regex: /\bputs\s+/, tool: "puts" },
  { languages: ["php"], regex: /\b(var_dump|print_r)\s*\(/, tool: "var_dump/print_r" },
  { languages: ["swift"], regex: /\bprint\s*\(/, tool: "print()" },
  { languages: ["rust"], regex: /println!\s*\(/, tool: "println!" },
  { languages: ["cpp", "c"], regex: /\bprintf\s*\(|std::cout/, tool: "printf/std::cout" },
  { languages: ["dart"], regex: /\bprint\s*\(/, tool: "print()" },
  { languages: ["scala"], regex: /\bprintln\s*\(/, tool: "println" },
  { languages: ["objectivec"], regex: /NSLog\s*\(/, tool: "NSLog" },
];

function findDebugStatements(file) {
  const pattern = DEBUG_STATEMENT_PATTERNS.find(
    (candidate) => candidate.languages.includes(file.language) && candidate.regex.test(file.content)
  );
  if (!pattern) return [];
  return [
    makeIssue(
      file.relativePath,
      "low",
      `Debug output (${pattern.tool}) left in code.`,
      "Remove debug prints or replace with a logging library that can be controlled per environment."
    ),
  ];
}

// Catch-style languages all share the `catch (...) { }` shape; Python and Go
// use different idioms for "I noticed an error and did nothing about it".
const CATCH_STYLE_LANGUAGES = new Set([
  "javascript",
  "typescript",
  "java",
  "kotlin",
  "csharp",
  "cpp",
  "c",
  "php",
  "scala",
  "dart",
]);

function findIgnoredErrors(file) {
  if (CATCH_STYLE_LANGUAGES.has(file.language)) {
    if (/catch\s*\([^)]*\)\s*\{\s*\}/.test(file.content)) {
      return [
        makeIssue(
          file.relativePath,
          "medium",
          "Empty catch block silently swallows exceptions.",
          "Handle the exception meaningfully or at least log it — never leave a catch block empty."
        ),
      ];
    }
  } else if (file.language === "python") {
    if (/except\s*:/.test(file.content) || /except[^:]*:\s*pass\b/.test(file.content)) {
      return [
        makeIssue(
          file.relativePath,
          "medium",
          "Bare except / except-pass silently swallows exceptions.",
          "Catch specific exception types and handle or log them instead of silently passing."
        ),
      ];
    }
  } else if (file.language === "go") {
    if (/if\s+err\s*!=\s*nil\s*\{\s*\}/.test(file.content)) {
      return [
        makeIssue(
          file.relativePath,
          "medium",
          "Error is checked but ignored (empty `if err != nil` block).",
          "Handle the error: return it, log it, or wrap it with more context."
        ),
      ];
    }
  }
  return [];
}

// ---------- JavaScript / TypeScript specific ----------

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

// ---------- Kotlin specific ----------

function findKotlinIssues(file) {
  if (/GlobalScope\.launch/.test(file.content)) {
    return [
      makeIssue(
        file.relativePath,
        "medium",
        "GlobalScope.launch starts a coroutine that isn't tied to any lifecycle, risking leaks.",
        "Launch coroutines in a scoped CoroutineScope (e.g. viewModelScope, lifecycleScope) instead of GlobalScope."
      ),
    ];
  }
  return [];
}

// ---------- C# specific ----------

function findCsharpIssues(file) {
  if (/\basync\s+void\s+\w+\s*\(/.test(file.content)) {
    return [
      makeIssue(
        file.relativePath,
        "medium",
        '"async void" method found; exceptions thrown inside it cannot be caught by the caller.',
        'Use "async Task" instead of "async void", except for top-level UI event handlers.'
      ),
    ];
  }
  return [];
}

const LANGUAGE_SPECIFIC_CHECKS = {
  kotlin: findKotlinIssues,
  csharp: findCsharpIssues,
};

export function analyzeFile(file) {
  const issues = [
    ...findInsecurePatterns(file),
    ...findCodeDuplication(file),
    ...findLongFile(file),
    ...findDebugStatements(file),
    ...findIgnoredErrors(file),
  ];

  if (JS_LANGUAGES.has(file.language)) {
    issues.push(...findUnusedVariables(file), ...findBadNaming(file), ...findAntiPatterns(file));
  } else if (LANGUAGE_SPECIFIC_CHECKS[file.language]) {
    issues.push(...LANGUAGE_SPECIFIC_CHECKS[file.language](file));
  }

  return issues;
}

export function analyzeFiles(files) {
  return files.flatMap((file) => analyzeFile(file));
}
