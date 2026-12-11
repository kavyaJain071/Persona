# Project guide

- `frontend/` is the React 19/Vite SPA. API calls go through
  `frontend/src/api.js`; preserve the `/api` prefix so Vite and Nginx can proxy
  requests to Flask without browser-side localhost URLs.
- `backend/` is the Flask API, MongoDB persistence layer, and Gemini/LangGraph
  generation workflow. Data access and Mongo indexes live in `database.py`;
  request/response schemas live in `schemas.py`.
- `docker-compose.yml` runs MongoDB, a one-shot role seeder, Gunicorn, and the
  Nginx-served production frontend. Use `docker compose up --build`; MongoDB
  data persists in the named volume.
- Copy `.env.example` to `.env` and set a random `SECRET_KEY`. `FLASK_API_KEY`
  is required for AI generation, but the app intentionally starts without it
  and returns HTTP 503 for AI-only actions.
- User roadmaps and interview sessions are private. When adding an endpoint
  that reads or changes them, verify ownership through the signed-in user and
  the roadmap's `user_id`.
- User documents may contain optional `preparation_preferences`; keep older
  MongoDB documents valid by providing defaults when those fields are absent.
- Run backend schema tests with
  `python -m unittest discover -s backend\tests`; build the frontend with
  `npm run build` from `frontend/`.
