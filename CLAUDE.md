# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Persona is an interview/internship prep app for students: personalized study roadmaps, timed voice or typed mock interviews, AI feedback, a daily study plan and spaced-review practice cards. `README.md` has user-facing setup.

## Commands

Full stack (MongoDB, role seeder, Gunicorn API, Nginx frontend) on <http://localhost:8080>:

```powershell
docker compose up --build
```

Local development needs a running MongoDB and a root `.env` (copy `.env.example`; `SECRET_KEY` is mandatory, `FLASK_API_KEY` is only needed for AI generation). Run the backend from the repository root, as a module, because it uses relative imports:

```powershell
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

```powershell
.venv\Scripts\python.exe -m backend.seed
```

```powershell
.venv\Scripts\python.exe -m backend.app
```

In `frontend/`: `npm ci`, `npm run dev`, `npm run build`, `npm run lint`.

Backend tests (`unittest`), all and a single one. `test_routes.py` needs a running MongoDB (it uses and drops its own `persona_route_tests` database) and is skipped without one:

```powershell
.venv\Scripts\python.exe -m unittest discover -s backend\tests
```

```powershell
.venv\Scripts\python.exe -m unittest backend.tests.test_topic_practice.TopicPracticeScheduleTests.test_easy_rating_uses_longer_initial_interval
```

There are no frontend tests.

Without a local Node or Python environment, run tests in the built API image, and lint and build through Docker:

```powershell
docker compose exec -T api python -m unittest discover -s backend/tests
```

`docker compose up --build` runs the frontend production build. For lint, copy `frontend/` into a `node:22-alpine` container and run `npm ci && npx eslint .`.

## Architecture

**Request path.** The SPA calls Flask only through `apiFetch` (`frontend/src/api.js`), which prefixes `/api`. Vite (dev) and Nginx (prod) strip that prefix, so Flask routes have no `/api`. Auth is a 7-day JWT in an HttpOnly cookie (`backend/auth.py`; read the user with `current_user_id()` or `require_user()`, not `flask.session`); `ProtectedRoute` in `App.jsx` re-checks `/me` on every path change.

**Backend layout.** Core routes are in `backend/app.py`; newer features are blueprints in `backend/features/`, which use `features/common.py` for auth, IST, activity logging and `create_interview`, and reach the model through `app.extensions`. Anything testable without a database belongs in a pure module (`preparation.py`, `progress.py`, `applications.py`, `question_bank.py`, etc.). Importing `app.py` or anything that imports `database.py` pings MongoDB, so pure tests must not (that includes `seed.py`).

**Persistence.** MongoDB with integer `_id`s from a `counters` collection (`insert_document`/`next_id` in `database.py`, where indexes are also defined). Roadmaps, interviews, tasks and cards are private: check ownership through `user_id`. Roadmap interviews have no `user_id`; ownership goes through their roadmap (`_owned_interview`). Resume/JD mocks are the exception: `roadmap_id` is null and they carry `user_id`, `title` and `passing_score`, so queries over interviews need both cases. Older documents may lack newer fields, so read them with defaults. `DELETE /roadmap/<id>` cascades by hand, so a new collection keyed to roadmaps must be added there.

**AI generation.** A one-node LangGraph in `ai_workflow.py` calls Gemini with a Pydantic schema as structured output. `schemas.py` enforces exact counts (10 questions, 10 feedback entries, 5 strengths/weaknesses/recommendations, 5 practice cards), so prompts and schemas must change together. Without `FLASK_API_KEY`, `generation_graph` is `None` and AI routes return 503 while saved data stays readable.

**Learning loop** (spans several routes):

1. `POST /generate-roadmap` stores the model's `roadmap_json` on the roadmap; `current_step` gates which steps can be interviewed.
2. `GET /preparation-tasks` lazily materializes study and mock-interview tasks from the roadmap, idempotent by `task_key` (`preparation.py` picks dates).
3. An interview session advances `current_question` per submitted answer and is finished when it exceeds `total_questions`.
4. `GET /interview/<id>/feedback` generates feedback on first read, then serves the cached copy. Generating it completes the matching mock-interview task; a passing score (the step's `passing_score`) also advances `current_step`. Finished interviews without feedback appear in history as pending (`feedback_ready: false`).
5. Topic practice cards are generated once per (roadmap, step, topic) and rescheduled by `topic_practice.py`.
6. Practice actions call `record_activity`, which feeds the streak on the Progress page.

**Managed content.** Roles, question bank, coding problems, aptitude questions, companies and events live in MongoDB and are edited at `/admin` (`features/admin.py`, one `Resource` per kind, validators in `content.py`; form fields in `components/adminSections.js`). `seed.py` only inserts missing entries from the `*_questions.py`, `coding_problems.py` and `company_types.py` modules, so editing those does not change an existing database. Entries are hidden (`active: false`), never deleted. Admin rights come only from `python -m backend.make_admin <username>`.

**Code execution.** Submitted code runs only in the `runner` service (`runner/server.py`), reached over a Unix socket (`runner_client.py`, `RUNNER_SOCKET`). It has no network and never receives expected outputs. Never run student code anywhere else. `test_runner_live.py` tests the sandbox and is skipped when it is absent. Built-in problems compute hidden expected outputs from their reference solver at seed time.

**Countdown plans** (`features/prep.py`, `prep_plan.py`) create `preparation_tasks` with `roadmap_id: null`, `plan_id` and `task_type: "prep"`.

"Today" is computed in `Asia/Kolkata` (`IST` in `app.py`).

**Roles** come from `seed.py`, which only inserts missing titles (editing an existing role there does not update the database). Topics are encoded as `"Topic:Lang1,Lang2|Topic:"` strings and parsed in `RolePage.jsx`.

**Frontend.** React 19 + Vite + Tailwind 4 (configured in `index.css`; dark mode is the `.dark` class set by `ThemeContext`). `InterviewPage.jsx` is a timer-driven state machine (`loading → preparing → answering → submitting`) using the browser's Web Speech APIs, which only work fully in Chromium browsers.
