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
- simple-git (clone repos)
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
├── backend/
│   ├── src/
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
├── database.sqlite
└── README.md
```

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
