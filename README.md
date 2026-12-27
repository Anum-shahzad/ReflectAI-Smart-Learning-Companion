<div align="center">
  <img src="assets/reflectai-landing.webp" alt="ReflectAI landing page — Explain it in your own words. Find out if you actually get it." width="100%" />

  <h1>ReflectAI</h1>
  <p><strong>Understand concepts. Explain them in your own words. Measure what you actually know.</strong></p>
  <p>
    An AI-powered learning companion that evaluates conceptual understanding through written or spoken explanations, then helps learners practise, improve, and track their mastery.
  </p>
  <p>
    <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" alt="React 18" />
    <img src="https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white" alt="Node.js 20 or later" />
    <img src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white" alt="Express 4" />
    <img src="https://img.shields.io/badge/MySQL-Compatible-4479A1?logo=mysql&logoColor=white" alt="MySQL compatible" />
    <img src="https://img.shields.io/badge/AI-Groq%20API-F55036" alt="Groq API" />
  </p>
</div>

---

## About the project

ReflectAI is a learning platform built around a simple idea: **recognising an answer is not the same as understanding a concept.** Instead of relying only on multiple-choice questions, it asks learners to explain what they know in their own words and evaluates the substance of that explanation.

A learner can choose a topic or a lecture, submit a typed explanation or use the microphone, and receive feedback on **accuracy, clarity, and depth**. For lecture-based evaluations, ReflectAI uses learning objectives as a reference rubric, identifies missing or incorrect concepts, and gives evidence-based feedback tied to the learner's response.

The platform also brings learning content, practice activities, an AI study companion named **Mizu**, saved notes, and progress analytics into one workspace.

## Key features

### Explain and evaluate
- Submit a concept explanation as text or use speech recognition to dictate it.
- Receive separate scores for accuracy, clarity, and depth.
- Review detailed feedback, missing concepts, misconceptions, and revision guidance.
- Evaluate against lecture-specific learning objectives when a lecture is selected.
- Compare your response with reference explanations after submitting.
- Repeated submissions against the same lecture rubric and answer are recognised to avoid treating an identical response as new evidence.

### Learn and practise
- Browse a structured library of programming and computer-science learning paths.
- Search lectures and filter learning content.
- Read lecture material and mark lectures as complete.
- Bookmark lectures for later.
- Take lecture quizzes and submit answers for scoring.
- Work through practice exercises in multiple formats: multiple choice, output prediction, debugging, coding, and scenario-based questions.
- Receive hints after incorrect attempts and reveal a solution when needed.
- Run coding exercise tests in the browser.

### Mizu — AI learning companion
- Ask questions about computer-science topics and lecture material.
- Get help with code, concepts, and evaluation feedback.
- Use lecture, exercise, and learning context to make assistance more relevant.
- Keep conversations organised and revisit previous chats.
- See Mizu's lightweight in-app reactions while studying.

### Notes and progress
- Generate AI-assisted study notes for a topic.
- Save, revisit, and delete generated notes.
- Review evaluation history and individual submissions.
- Explore progress analytics, including evaluation scores, score trends, frequently evaluated topics, and recent study activity.
- View learning mastery, weak areas, and recommended next steps based on recorded learning evidence.

### Accounts and application experience
- Register, sign in, update the profile name, and sign out.
- Use protected dashboard routes and session-based authentication.
- Navigate directly to a selected dashboard tab, course, or lecture through URL parameters.
- Use a responsive dashboard and a dedicated landing page.

## How ReflectAI works

1. **Choose a topic or lecture.** Start with a concept you want to understand or select material from the learning library.
2. **Explain it yourself.** Write your explanation or dictate it using the microphone.
3. **Get evaluated.** ReflectAI analyses the explanation and returns scores with feedback. When a lecture is selected, the evaluation is grounded in its learning objectives.
4. **Strengthen weak areas.** Review missing concepts, ask Mizu for help, and complete relevant practice exercises.
5. **Track your progress.** Your evaluations, practice attempts, quiz results, and learning activity contribute to your history and progress views.

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React 18, Vite, React Router, Tailwind CSS |
| UI and content rendering | Custom React components, React Markdown, remark-gfm |
| Backend | Node.js, Express 4 |
| Database | MySQL-compatible database, MySQL2 |
| AI integration | Groq SDK; configurable Groq chat-completion model |
| Authentication | JSON Web Tokens, HTTP-only cookies, bcrypt |
| Validation and security | Zod, Helmet, CORS restrictions, rate limiting |
| Testing | Vitest, Testing Library, Node.js test runner |
| CI | GitHub Actions with frontend and backend test jobs |

## Project structure

```text
ReflectAI/
├── assets/
│   └── reflectai-landing.webp       # README landing-page image
├── backend/
│   ├── config/                      # Database, session, and AI model configuration
│   ├── content/                     # Authored Python and JavaScript objectives/exercises
│   ├── lib/                         # AI parsing, prompts, grading, mastery, and utilities
│   ├── middleware/                  # Authentication, validation, and rate limits
│   ├── repositories/                # Database access layer
│   ├── routes/                      # Express API routes
│   ├── services/                    # Application and learning logic
│   ├── test/                        # Backend tests
│   ├── setup-db.js                  # Fresh database setup and content seeding
│   ├── migrate.js                   # Existing database migrations
│   └── server.js                    # Backend entry point
├── database/
│   ├── schema.sql                   # Core relational schema
│   ├── quizzes.sql                  # Quiz seed data
│   └── ...                          # Lecture content seed files
├── frontend/
│   ├── src/
│   │   ├── api/                     # Axios API client
│   │   ├── assets/                  # Landing-page product visuals and icons
│   │   ├── components/              # Learning, evaluation, Mizu, and dashboard UI
│   │   ├── context/                 # Authentication context
│   │   ├── hooks/                   # Reusable React hooks
│   │   ├── pages/                   # Landing, login, register, and dashboard pages
│   │   └── test/                    # Frontend tests
│   └── ...                          # Vite and Tailwind configuration
├── .env.example
└── .github/workflows/ci.yml         # GitHub Actions workflow
```

## Getting started

### Prerequisites

Install the following before running the project:

- Node.js **20.19 or later** (the repository's `.nvmrc` specifies Node 22).
- npm.
- MySQL or a compatible MariaDB server.
- A Groq API key for AI-powered evaluation, notes, and Mizu features.

### 1. Clone the repository

```bash
git clone https://github.com/Anum-shahzad/ReflectAI-Smart-Learning-Companion.git
cd ReflectAI
```

### 2. Configure environment variables

Create a `.env` file inside the `backend/` directory using the root `.env.example` as a reference:

```bash
cp .env.example backend/.env
```

Set the database credentials, a strong JWT secret, and your Groq API key:

```env
DB_HOST=localhost
DB_USER=root
DB_PORT=3306
DB_PASSWORD=your_database_password
DB_NAME=reflectai

JWT_SECRET=replace_with_a_long_random_secret_at_least_32_characters
GROQ_API_KEY=your_groq_api_key

PORT=5001
NODE_ENV=development
COOKIE_SAMESITE=lax
TRUST_PROXY=
CLIENT_URL=http://localhost:5173
```

`GROQ_MODEL` is optional. The backend has a default model configured in `backend/config/model.js`; set `GROQ_MODEL` if you want to override it with a model available to your Groq account.

For local development, the frontend uses Vite's `/api` proxy to reach `http://localhost:5001`. If you deploy the frontend and backend separately, configure the frontend API URL (`VITE_API_URL`) and backend `CLIENT_URL` for your deployment origins, and configure secure cookie settings for your hosting environment.

### 3. Install dependencies

Open a terminal in the project root and install backend dependencies:

```bash
cd backend
npm install
```

In a second terminal, install frontend dependencies:

```bash
cd frontend
npm install
```

### 4. Create and seed the database

Make sure your database server is running and the configured database user can create databases and tables. From the backend directory, run:

```bash
npm run db:setup
```

This creates a fresh database, loads the core schema and lecture seed files, loads quiz data, runs migrations, and synchronises authored learning objectives and exercises.

> **Important:** `npm run db:setup` is intended for a new, empty database. It refuses to run if the configured database already contains tables. For an existing ReflectAI database, use `npm run db:migrate` instead.

### 5. Start the backend

From `backend/`:

```bash
npm run dev
```

The API runs at `http://localhost:5001`. Check `http://localhost:5001/api/health` to confirm that the server is responding.

### 6. Start the frontend

From `frontend/` in the second terminal:

```bash
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). Register an account to access the dashboard.

## Available scripts

### Backend (`backend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the API with Node's watch mode. |
| `npm start` | Start the API normally. |
| `npm run db:setup` | Create a fresh database and load schema and seed content. |
| `npm run db:migrate` | Apply database migrations and synchronise authored learning content. |
| `npm test` | Run the complete backend test suite. |
| `npm run test:unit` | Run the selected AI, analytics, learning, and content unit tests. |
| `npm run generate:practice` | Run the practice-generation script. |
| `npm run check:grading` | Run the grading-check script. |

### Frontend (`frontend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Build the production frontend bundle. |
| `npm run preview` | Preview the production build locally. |
| `npm test` | Run the frontend Vitest suite. |

## API overview

All application endpoints are served under `/api`.

| Route group | Main capabilities |
|---|---|
| `/api/auth` | Registration, login, logout, current user, and profile update |
| `/api/evaluate` | Submit explanations, view evaluation history/details, and retrieve lecture rubrics |
| `/api/notes` | Generate, save, list, retrieve, and delete notes |
| `/api/chat` | Send messages, manage conversations, and retrieve chat history |
| `/api/mizu` | Request Mizu reactions |
| `/api/paths` | Browse learning paths, search lectures, bookmark/complete lectures, and take quizzes |
| `/api/learning` | Retrieve learning overview, generate/list exercises, submit attempts, and reveal solutions |
| `/api/analytics` | Retrieve learning and evaluation analytics |
| `/api/health` | Health check |

Protected routes require a valid authenticated session. Request bodies and parameters are validated on the backend.

## Testing and continuous integration

The repository includes tests for AI response parsing, analytics date handling, learning mastery and recommendations, exercise grading, content validation, API authentication and ownership, evaluation workflows, quizzes, and frontend components.

GitHub Actions runs backend tests against a MariaDB service and runs frontend tests and a production build on pushes and pull requests.

Run the suites locally:

```bash
# Terminal 1
cd backend
npm test

# Terminal 2
cd frontend
npm test
npm run build
```

## Security notes

- Passwords are hashed with bcrypt.
- Authentication uses signed JWTs stored in HTTP-only cookies.
- Session revocation is supported through a token-version check.
- Helmet applies security-related HTTP headers.
- CORS and request-origin checks restrict cross-origin requests.
- Authentication and AI endpoints use rate limiting.
- Request data is validated before reaching application services.
- Database queries use parameterised statements through the repository layer.
- AI provider errors are handled by the backend rather than exposing provider details to the client.

Before deployment, use a strong JWT secret, keep API keys out of source control, configure HTTPS and secure cookie settings, and set the correct frontend/backend origins.

## Project ownership

**ReflectAI is an original project designed and developed by Anum Shahzad.**

Built to make learning more reflective, measurable, and focused on genuine conceptual understanding.

---

<div align="center">
  <strong>ReflectAI</strong><br />
  <sub>Explain it. Understand it. Improve it.</sub>
</div>
