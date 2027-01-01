<div align="center">
  <a href="https://reflectai-web.vercel.app">
    <img src="assets/reflectai-landing.webp" alt="ReflectAI landing page" width="100%" />
  </a>

  <h1>ReflectAI</h1>
  <p><strong>Understand it. Explain it. Improve it.</strong></p>
  <p>An AI-powered learning companion that helps students test their understanding by explaining concepts in their own words.</p>
  <p>
    <a href="https://reflectai-web.vercel.app">
      <img src="https://img.shields.io/badge/Live%20Demo-Try%20ReflectAI-C2359F?style=for-the-badge&logo=vercel&logoColor=white" alt="Try ReflectAI" />
    </a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" alt="React 18" />
    <img src="https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white" alt="Node.js 20 or later" />
    <img src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white" alt="Express 4" />
    <img src="https://img.shields.io/badge/Database-MySQL%20Compatible-4479A1?logo=mysql&logoColor=white" alt="MySQL compatible database" />
    <img src="https://img.shields.io/badge/AI-Groq%20API-F55036" alt="Groq API" />
  </p>
</div>

---

## About ReflectAI

Reading a topic or recognising the correct answer does not always mean you understand it.

**ReflectAI helps learners find out what they actually understand.** Instead of relying only on multiple-choice questions, it asks students to explain concepts in their own words. AI then evaluates their explanations and gives feedback on accuracy, clarity, and depth.

Students can learn from lectures, practise with exercises and quizzes, ask questions using **Mizu** (the AI study companion), save notes, and follow their learning progress in one place.

## Features

### Explain and evaluate
- Explain a concept through text or speech input.
- Get separate scores for accuracy, clarity, and depth.
- See feedback on missing concepts, mistakes, and misconceptions.
- Evaluate lecture explanations using lecture-specific learning objectives.
- Review reference explanations and previous submissions.

### Learn and practise
- Explore programming and computer-science learning paths.
- Read lectures, bookmark content, and track completed lessons.
- Take quizzes and receive scores.
- Practise with multiple-choice, coding, debugging, output-prediction, and scenario-based exercises.
- Get hints and view solutions when needed.
- Run coding exercise tests in the browser.

### Mizu: your AI study companion
- Ask questions about concepts, code, and lecture material.
- Get help based on your learning context.
- Keep conversations organised and revisit previous chats.

### Notes and progress
- Generate and save AI-assisted study notes.
- Review past evaluations and submissions.
- Track scores, learning activity, and progress over time.
- Identify weak areas and see recommended next steps.

## How it works

1. **Choose a topic or lecture** you want to understand.
2. **Explain it in your own words** by typing or using speech input.
3. **Get your evaluation** with scores and personalised feedback.
4. **Work on weak areas** with Mizu, notes, and practice exercises.
5. **Track your improvement** through your learning history and progress dashboard.

## Tech stack

| Part | Technologies |
|---|---|
| Frontend | React 18, Vite, React Router, Tailwind CSS |
| Backend | Node.js, Express 4 |
| Database | MySQL-compatible database, MySQL2 |
| AI | Groq API |
| Authentication | JWT, HTTP-only cookies, bcrypt |
| Validation and security | Zod, Helmet, CORS, rate limiting |
| Testing | Vitest, Testing Library, Node.js test runner |
| Deployment | Vercel, TiDB Cloud Starter |

## Project structure

```text
ReflectAI/
├── assets/
│   └── reflectai-landing.webp
├── backend/
│   ├── config/
│   ├── content/
│   ├── lib/
│   ├── middleware/
│   ├── repositories/
│   ├── routes/
│   ├── services/
│   ├── test/
│   ├── setup-db.js
│   ├── migrate.js
│   └── server.js
├── database/
│   ├── schema.sql
│   ├── quizzes.sql
│   └── ...
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── test/
│   └── vercel.json
├── .env.example
└── .github/
    └── workflows/
        └── ci.yml
```

## Run locally

### Requirements
- Node.js 20.19 or later (Node 22 is specified in `.nvmrc`).
- npm
- MySQL or a compatible MariaDB database.
- A Groq API key.

### 1. Clone the repository

```bash
git clone https://github.com/Anum-shahzad/ReflectAI-Smart-Learning-Companion.git
cd ReflectAI-Smart-Learning-Companion
```

### 2. Set up environment variables

Create `backend/.env` using the root `.env.example` file as a guide.

Add your database details and API credentials:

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

`GROQ_MODEL` is optional. The backend uses a default model if you do not set one. For a cloud database that requires TLS, set `DB_SSL=true`.

### 3. Install dependencies

Open a terminal in the project root:

```bash
cd backend
npm install
```

In a second terminal:

```bash
cd frontend
npm install
```

### 4. Set up the database

Make sure your database server is running. From the `backend` directory, run:

```bash
npm run db:setup
```

This creates the database, imports the schema and learning content, and applies the required setup.

> **Note:** `db:setup` is for a new, empty database. If you already have a ReflectAI database, use `npm run db:migrate` instead.

### 5. Start the backend

From the `backend` directory:

```bash
npm run dev
```

The API runs at `http://localhost:5001`. You can check that it is running at `http://localhost:5001/api/health`.

### 6. Start the frontend

From the `frontend` directory, run:

```bash
npm run dev
```

Open the local URL shown in the terminal, usually `http://localhost:5173`.

## Useful commands

### Backend

| Command | What it does |
|---|---|
| `npm run dev` | Starts the backend in development mode |
| `npm start` | Starts the backend normally |
| `npm run db:setup` | Sets up a fresh database |
| `npm run db:migrate` | Applies database migrations |
| `npm test` | Runs backend tests |
| `npm run test:unit` | Runs selected unit tests |
| `npm run generate:practice` | Runs the practice-generation script |
| `npm run check:grading` | Runs the grading-check script |

### Frontend

| Command | What it does |
|---|---|
| `npm run dev` | Starts the frontend locally |
| `npm run build` | Creates a production build |
| `npm run preview` | Previews the production build |
| `npm test` | Runs frontend tests |

## Deployment

The live project is deployed using:

- **Frontend:** Vercel
- **Backend:** Vercel Functions
- **Database:** TiDB Cloud Starter
- **AI integration:** Groq API

The frontend and backend are deployed as separate Vercel projects from the same repository. The backend requires the database credentials, `JWT_SECRET`, `GROQ_API_KEY`, `NODE_ENV=production`, `TRUST_PROXY=1`, and the frontend URL in `CLIENT_URL`.

To deploy your own instance, create and configure the database first, run the database setup, deploy the backend, and then configure the frontend to use the backend API. Keep `VITE_API_URL` unset for the current same-domain cookie setup.

## Testing

ReflectAI includes frontend and backend tests for authentication, evaluation, learning features, analytics, exercise grading, content, and UI components.

Run the tests from their respective folders:

```bash
# Backend
cd backend
npm test

# Frontend
cd frontend
npm test
npm run build
```

GitHub Actions also runs backend tests, frontend tests, and a production build when changes are pushed or pull requests are opened.

## Security

ReflectAI includes:
- Password hashing with bcrypt.
- JWT authentication stored in HTTP-only cookies.
- Session revocation support.
- Security headers through Helmet.
- CORS and request-origin checks.
- Rate limiting for authentication and AI endpoints.
- Backend validation for request data.
- Parameterised database queries.

Keep API keys and database credentials in environment variables. Do not commit your `.env` file.

## Project creator

**Designed and developed independently by Anum Shahzad.**

ReflectAI was built to make learning more active, reflective, and focused on real understanding.

---

<div align="center">
  <strong>ReflectAI</strong><br />
  <sub>Explain it. Understand it. Improve it.</sub>
</div>
