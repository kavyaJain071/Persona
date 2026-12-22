# Persona

Persona helps students prepare for technical interviews with personalized study
roadmaps, timed mock interviews, and question-by-question feedback.

## Run with Docker Compose

Requirements: Docker Desktop with Compose enabled.

1. Copy `.env.example` to `.env`.
2. Set `SECRET_KEY` in `.env` to a long random value. Add a Google AI API key to
   `FLASK_API_KEY` to enable AI roadmap, question, and feedback generation.
3. Start the stack:

   ```powershell
   docker compose up --build
   ```

4. Open <http://localhost:8080>, create an account, and choose a role.

Login uses a JWT, signed with `SECRET_KEY` and kept in an HttpOnly cookie for
seven days. Changing `SECRET_KEY` signs everyone out.

MongoDB data is stored in the `persona-mongo` Docker volume. Without
`FLASK_API_KEY`, account, role browsing, and saved data still work, but AI
generation endpoints return a clear service-unavailable message. Set
`SESSION_COOKIE_SECURE=true` when serving the site over HTTPS. Change `PORT` in
`.env` to expose the frontend on a different local port.

Stop the containers with `docker compose down`; add `-v` only if you explicitly
want to delete the saved MongoDB data.

## Local development

Start MongoDB and configure `SECRET_KEY`, `FLASK_API_KEY`, and
`MONGODB_URI` in a root `.env` file. Then start the API and frontend in separate
terminals:

```powershell
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.venv\Scripts\python.exe -m backend.app
```

```powershell
cd frontend
npm ci
npm run dev
```

The Vite development server proxies `/api` requests to `http://localhost:5000`.
Run backend schema tests from the repository root:

```powershell
.venv\Scripts\python.exe -m unittest discover -s backend\tests
```

## Interview preparation features

- Role- and topic-specific roadmaps, adapted to experience level and available
  weekly study time.
- Optional target-company and interview-date context, persisted as personal
  preparation preferences.
- Behavioral STAR-story, company research, and repeated-practice checkpoints
  in generated roadmaps.
- Timed voice or typed mock interviews with a code editor, saved answers,
  feedback, and interview history.
- A daily preparation plan derived from each roadmap, with study checklists,
  completed-task tracking, visible carry-forward for overdue tasks, and manual
  rescheduling.
- AI-generated topic practice cards with reference answers and a spaced-review
  schedule based on how well the student recalled each answer.
- Roadmap progress, average completed-interview scores and a countdown to the
  target interview date on the dashboard.
- Coding practice: 36 problems checked against real test cases in Python,
  JavaScript, Java or C++, with an optional AI review.
- Aptitude tests: timed quantitative, logical and verbal tests with explanations.
- Company Prep and Events: dated countdown plans for a company, an event or an
  application. No AI key needed.
- Admin panel for roles, questions, problems, companies and events.
- A built-in question bank (HR and five roles) with model answers and progress
  marks. No AI key needed.
- Application tracker: status, deadlines and interview dates, with the next two
  weeks shown on the dashboard.
- Progress page: practice streak, score trend, skill averages and weak areas.
- Resume Mock: an interview generated from a pasted resume or job description.
  The text is sent to Google's AI and is not saved.
- Weak Spots: retry interview questions that scored below 60, without using AI.
- Story Bank: write and keep STAR stories for HR and behavioral rounds.

Generating a new topic practice set requires `FLASK_API_KEY`. Previously saved
cards and their due reviews remain available without generating another set.

## Legacy SQLite migration

`backend/migrate_sqlite_to_mongo.py` imports the legacy SQLite database into
MongoDB without overwriting existing documents. The local `instance/` database
is intentionally excluded from Docker build contexts; run the migration from a
local Python environment where that file and the target MongoDB are available:

```powershell
.venv\Scripts\python.exe -m backend.migrate_sqlite_to_mongo
```

## Admin access

Register on the site, then grant admin rights from the server:

```powershell
docker compose exec api python -m backend.make_admin your-username
```

The Admin page then appears in the account menu.

## Running students' code

The `runner` service compiles and runs submitted code with no network, a
read-only filesystem, an unprivileged user and limits on time, memory and
processes. It works only with Docker Compose; without it, coding practice can
be read but not run.

This is suitable for your own machine or a college group. Before putting it on
the public internet, run it under stronger isolation such as gVisor or on a
separate virtual machine.
