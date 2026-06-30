# AI Code Reviewer Bot (GitHub-Style Project)

## Overview
The AI Code Reviewer is a fullstack developer tool that analyzes GitHub repositories and provides automated, senior-level code reviews using a combination of static analysis and AI reasoning.

It helps developers (especially students) understand code quality, detect bugs, improve structure, and learn best practices.

---

## Core Idea
Input a GitHub repository or uploaded project → analyze code → generate structured review → display results in a clean dashboard.

---

## Key Features (MVP)

### 1. Repository Input
- Accept GitHub repo URL
- Optional ZIP upload support

### 2. Code Processing
- Clone repository using Git
- Extract and parse files
- Filter supported languages: JS, TS, Python, Java, Kotlin, C#, Go, Ruby, PHP, C/C++, Swift, Rust, Scala, Objective-C, Dart

### 3. Static Analysis Engine
Detect:
- unused variables
- bad naming conventions
- code duplication
- insecure patterns (e.g. SQL injection risks)
- anti-patterns in functions

### 4. AI Review Engine
Uses LLM (Gemini/OpenAI) to:
- explain issues in simple language
- suggest improvements
- act like a senior developer reviewer

### 5. Review Dashboard
Displays:
- file-by-file analysis
- issue severity (low / medium / high)
- AI explanation
- suggested fix snippets

---

## Tech Stack

### Frontend
- React or Next.js
- TailwindCSS (optional)

### Backend
- Node.js + Express

### Database
- SQLite (MVP)
- Later upgrade → PostgreSQL

### AI Layer
- Gemini API or OpenAI API

### Tools
- GitHub zipball download via `fetch` + adm-zip (fetch repos — avoids depending on a `git` binary, which isn't available in Vercel's serverless runtime)
- multer (file upload)
- eslint (optional static checks)

---

## System Architecture

```
GitHub Repo / ZIP Upload
        ↓
Repository Fetcher (clone/extract)
        ↓
File Parser (split + filter code files)
        ↓
Static Analysis Engine
        ↓
AI Review Engine (LLM processing)
        ↓
Structured Review Generator
        ↓
Database Storage (SQLite)
        ↓
Frontend Dashboard
```

---

## Database Schema (SQLite)

### Users Table (optional MVP)
- id (primary key)
- name
- email
- created_at

### Repositories Table
- id
- repo_url
- local_path
- created_at

### Reviews Table
- id
- repo_id
- summary
- created_at

### Issues Table
- id
- repo_id
- file_path
- severity (low/medium/high)
- message
- suggestion
- ai_explanation

---

## API Endpoints

### POST /api/analyze
Input:
- repo_url

Output:
- analysis_id
- status

---

### GET /api/review/:id
Returns:
- full AI review
- issues list
- summary

---

### POST /api/upload
- Upload ZIP project
- returns analysis_id

---

## AI Pipeline

1. Extract code from repo
2. Split into chunks (by file/function)
3. Send structured prompts to LLM:
   - "Analyze this code like a senior engineer"
   - "List bugs, improvements, and security issues"
4. Normalize response into JSON format
5. Store in database

---

## Folder Structure

```
ai-code-reviewer/
│
├── api/                  # deployed to Vercel as a single serverless function
│   ├── index.js          # serverless entry point (exports the Express app)
│   ├── _lib/              # underscore prefix: Vercel won't treat these as functions
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── db/
│   │   └── app.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── services/
│   │   └── App.js
│   └── package.json
│
├── vercel.json
├── database.sqlite
└── README.md
```

---

## Deployment (Vercel, single project)

Both apps deploy together as one Vercel project (`vercel.json` at the repo root):

- `frontend/` is built with Vite and served as static output.
- `api/index.js` is built as one serverless function; `/api/*` requests are rewritten to it, so the frontend calls a same-origin `/api` path (no separate backend URL needed).

In the Vercel project's Environment Variables, set:
- `AI_PROVIDER` (`gemini` or `openai`)
- `GEMINI_API_KEY` or `OPENAI_API_KEY`

**Known limitation:** the backend uses `node:sqlite` writing to a local file and stores cloned/uploaded repos on local disk. Vercel's serverless filesystem is read-only except `/tmp`, and `/tmp` is wiped between invocations — so on Vercel, the database and any in-progress review data do **not** persist between requests/cold starts. This setup is fine for demoing the deployment, but for real persistent use the DB and file storage would need to move to a hosted service (e.g. Turso/Postgres + S3/Vercel Blob).

---

## Development Phases

### Phase 1 (MVP)
- Repo upload
- Basic static analysis
- AI review generation
- Simple dashboard

### Phase 2
- GitHub API integration
- Authentication system
- Review history
