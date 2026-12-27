# ReflectAI

An AI-powered learning platform for students. ReflectAI combines structured lecture content with AI tools — a tutor chatbot, smart note generation, self-evaluation with scoring, and a progress dashboard — all in one place.

---

## Tech Stack

**Frontend** — React 18, Vite, Tailwind CSS, React Router, Axios  
**Backend** — Node.js, Express.js  
**Database** — MySQL  
**AI** — Groq SDK (GPT-OSS 120B)  
**Auth** — JWT, bcrypt  

---

## Features

- User registration and login with JWT authentication
- Structured lecture viewer for HTML, Java, and JavaScript courses
- AI chatbot tutor (Mizu) powered by Groq for answering study questions
- AI-generated smart notes from any topic
- Self-evaluation system where AI scores your understanding
- Analytics dashboard to track progress over time
- Lecture search with course, level and bookmark filters
- Practice exercises (multiple choice, output prediction, debugging, coding, scenarios)
- Evaluation against each lecture's learning objectives
- Mizu beside the lecture, aware of the lecture and the student's weak points
- Topic mastery and next-step recommendations

## How learning is measured

- Only counted quiz, exercise and lecture-evaluation results change mastery. Reading, notes and chat do not.
- An attempt counts if there was no earlier attempt on the same item in the last 20 hours, and no solution shown or Mizu hint asked for it in that time.
- Scores are weighted: exercise 1, quiz 3, evaluation 3. Below a total weight of 3 a topic shows "Not enough evidence". Under 60% is "Needs review"; 80%+ with a weight of 4 or more is "Strong".
- In lecture evaluations the AI only judges each objective. The server computes the scores, and credit requires a quote from the student's text.
- Coding tests run in the student's browser, so those results are self-reported. Don't use them for marks.

## Practice content

Authored objectives and exercises live in `backend/content/` and load on `npm run db:setup` and `npm run db:migrate`.
They cover lectures 2-5 of Python and JavaScript and still need an instructor's review.
Other lectures get multiple-choice practice written by the AI when a student first presses "Start practice", then reused. A question is kept only if a second AI pass, without the answer key, picks the same option; none of them are reviewed by a person.
To prepare them all in advance, run `npm run generate:practice` in `backend` (uses your Groq quota; safe to stop and run again).
Other lectures get AI-written objectives the first time someone is evaluated on them (marked as unreviewed in the app).

After changing the model or grading prompt, run `npm run check:grading` in `backend` (uses your Groq key).

---

## Project layout

Backend requests go `routes` (HTTP and validation) → `services` (rules and transactions) → `repositories` (SQL).

## Install and test

Use Node 22 (see `.nvmrc`) and run `npm ci` in `backend` and `frontend`, which installs exactly what the lockfiles list.
`npm test` in either folder runs its tests. The backend tests need MySQL running and use their own temporary database.

## Setup

### Requirements

- Node.js v18+
- XAMPP (for MySQL)
- Groq API key — https://console.groq.com/keys

### Database

Start MySQL in XAMPP, fill in `backend/.env`, then in `backend` run `npm ci` and `npm run db:setup`. It only runs on an empty database. On an existing database, run `npm run db:migrate` instead.

### Backend

```bash
cd backend
cp .env.example .env
# Fill in your values in .env
npm ci
npm run dev
```

### Frontend

```bash
cd frontend
npm ci
npm run dev
```

The app runs at `http://localhost:5173`

---

## Environment Variables

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=reflectai
JWT_SECRET=your_secret_here
GROQ_API_KEY=gsk_...
CLIENT_URL=http://localhost:5173
```

---

## API Endpoints

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | /api/auth/register | No | Create account |
| POST | /api/auth/login | No | Login, returns JWT |
| GET | /api/auth/me | Yes | Get current user |
| POST | /api/chat | Yes | AI tutor message |
| GET | /api/chat/history | Yes | Get chat history |
| DELETE | /api/chat/history | Yes | Clear chat history |
| POST | /api/notes | Yes | Generate notes |
| GET | /api/notes | Yes | Get saved notes |
| POST | /api/evaluate | Yes | Submit for AI scoring |
| GET | /api/evaluate/history | Yes | Past evaluations |
| GET | /api/analytics | Yes | User progress data |
| GET | /api/paths | Yes | Learning paths |
| GET | /api/paths/search | Yes | Search and filter lectures |
| PUT/DELETE | /api/paths/lecture/:id/bookmark | Yes | Add or remove a bookmark |
| GET | /api/learning/overview | Yes | Mastery, recommendations, bookmarks |
| GET | /api/learning/lecture/:id/exercises | Yes | Exercises without answers |
| POST | /api/learning/lecture/:id/exercises | Yes | Create practice if a lecture has none |
| POST | /api/learning/exercises/:id/attempt | Yes | Check an answer |
| POST | /api/learning/exercises/:id/reveal | Yes | Show the solution |
| GET | /api/evaluate/rubric/:lectureId | Yes | Objectives for a lecture |
| GET | /api/health | No | Health check |
