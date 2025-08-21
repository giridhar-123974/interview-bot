# Interview Coach Backend (FastAPI)

## Setup

1. Create a virtual environment

```bash
python -m venv .venv
. .venv/Scripts/activate
```

2. Install dependencies

```bash
pip install -r backend/requirements.txt
```

3. Configure environment

Create `backend/.env` with:

```
GEMINI_API_KEY=your-key-here
ALLOWED_ORIGINS=http://localhost:8080
GEMINI_MODEL=gemini-1.5-flash
```

4. Run the server

```bash
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```

API:
- `GET /api/health`
- `POST /api/chat` { message: string, history?: [{ role: "user"|"assistant", content: string }] } 