# Persona

## Project layout

- `frontend/` contains the React/Vite application.
- `backend/` contains the Flask API, LangGraph workflow, Pydantic output schemas, and MongoDB access.
- `instance/interview.db` is the legacy SQLite database used by the one-time migration.

## Backend setup

1. Install Python dependencies from the repository root:

   ```powershell
   .venv\Scripts\python.exe -m pip install -r backend\requirements.txt
   ```

2. Set `FLASK_API_KEY` and `SECRET_KEY` in the root `.env` file. The MongoDB defaults are `mongodb://127.0.0.1:27017` and database `persona`; set `MONGODB_URI` and optionally `MONGODB_DATABASE` to use another deployment.
3. Start MongoDB, then migrate existing records:

   ```powershell
   .venv\Scripts\python.exe -m backend.migrate_sqlite_to_mongo
   ```

   The migration is safe to rerun: it inserts missing records and does not overwrite existing MongoDB documents. The SQLite database remains unchanged.

4. Start the API:

   ```powershell
   .venv\Scripts\python.exe -m backend.app
   ```

   To add the default role to an empty database, run `.venv\Scripts\python.exe -m backend.seed`.

LLM roadmap, question, and feedback responses are requested against Pydantic schemas and validated before being saved.

## Frontend setup

```powershell
cd frontend
npm ci
npm run dev
```
