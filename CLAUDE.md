# Mission Control - AI Operations Assistant

Take-home challenge for implementing Programmatic Tool Calling (PTC) with Claude API to orchestrate backend tools and answer operational questions.

## Purpose

Build an AI Operations Assistant using Claude's Programmatic Tool Calling to orchestrate multiple tools, analyze operational data, and stream results in real-time.

## Tech Stack

### Backend
- **Framework**: FastAPI (Python 3.12+) with SQLAlchemy + SQLite
- **Package Manager**: uv
- **Dependencies**: `backend/pyproject.toml:6-14`

### Frontend
- **Framework**: React 19.2 with Vite 7
- **Styling**: Tailwind CSS 4 + Radix UI primitives
- **Dependencies**: `frontend/package.json:12-25`

## Project Structure

```
backend/
├── main.py              # FastAPI app, CORS, lifespan
├── db/database.py       # SQLAlchemy setup (no models yet)
├── data/mock_data.py    # Mock data: teams, projects, incidents, budgets, feedback, deployments
├── routes/tools.py      # REST endpoints, /tools/definitions
└── services/tools.py    # Tool implementations with allowed_callers for PTC

frontend/
├── src/
│   ├── App.jsx          # Main UI (needs PTC integration)
│   ├── components/ui/   # Radix UI wrappers
│   └── lib/utils.js     # cn() className helper
└── package.json
```

## Key Directories

- **backend/services/**: Tool implementations with `allowed_callers: ["code_execution_20250825"]`
- **backend/routes/**: API endpoints exposing tools
- **backend/data/**: Mock data (BUDGETS, CUSTOMER_FEEDBACK, DEPLOYMENTS need tools)
- **backend/db/**: Database config (needs models for conversation persistence)
- **frontend/src/**: Main app (needs SSE client, content block rendering)

## Setup & Commands

### Backend
```bash
cd backend
cp .env.example .env  # Add ANTHROPIC_API_KEY
uv sync
uv run uvicorn main:app --reload  # http://localhost:8000
```
API Docs: http://localhost:8000/docs

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev    # http://localhost:5173
npm run build  # Production
npm run lint   # ESLint
```

## Environment Variables

**Backend**: `ANTHROPIC_API_KEY` (required), `APP_NAME`, `FRONTEND_URL`, `DEBUG`
**Frontend**: `VITE_API_URL`, `VITE_APP_NAME`

## Challenge Requirements

Answer these questions using PTC (see `README.md:38-49`):
1. Which departments are over budget?
2. What projects have declining customer satisfaction?
3. List engineers with unresolved P1+ incidents and their managers
4. Which project has the worst incident-to-deployment ratio?
5. Create a summary of infrastructure issues this month

## API Endpoints

**Tools**:
- `GET /tools/definitions` - TOOL_DEFINITIONS for Claude API
- `GET /tools/team-members?department={dept}`
- `GET /tools/projects?team_id={team}`
- `GET /tools/incidents?status={status}&severity={severity}`

**Health**: `GET /`, `GET /health`

Response format: `{data: [...], count: number}`

## Starter Tools (PTC Enabled)

`backend/services/tools.py:75-130` provides 3 tools:
- `get_team_members` - Employee records by department
- `get_projects` - Project data by team
- `get_incidents` - Incident reports by status/severity

All have `allowed_callers: ["code_execution_20250825"]` for PTC.

## Available Data (Needs Tools)

`backend/data/mock_data.py`:
- `BUDGETS` (line 111): Department budgets (allocated/spent/quarterly)
- `CUSTOMER_FEEDBACK` (line 120): Project NPS scores, trends
- `DEPLOYMENTS` (line 188): Deployment history (success/failure)

## Additional Documentation

- `.claude/docs/architectural_patterns.md` - Tool architecture, API patterns, component patterns, design decisions

## Important File References

**Backend**:
- `backend/main.py:1-40` - App setup, CORS, init_db
- `backend/services/tools.py:75-130` - TOOL_DEFINITIONS with PTC
- `backend/routes/tools.py:23-29` - Tool definitions endpoint
- `backend/db/database.py:14-23` - get_db(), init_db() patterns

**Frontend**:
- `frontend/src/App.jsx:73-91` - Message handling (needs PTC)
- `frontend/src/App.jsx:83-90` - Mock response (replace with SSE)
- `frontend/src/lib/utils.js:4-6` - cn() utility

**Data**:
- `backend/data/mock_data.py:14-41` - TEAM_MEMBERS
- `backend/data/mock_data.py:43-52` - PROJECTS
- `backend/data/mock_data.py:111-117` - BUDGETS (unused)
- `backend/data/mock_data.py:120-158` - CUSTOMER_FEEDBACK (unused)
- `backend/data/mock_data.py:188` - DEPLOYMENTS (unused)

## Implementation Overview

**Backend**: Create Claude client, implement SSE streaming, add conversation models, create tools for budget/feedback/deployments
**Frontend**: Add SSE client, enhance message format, render code blocks and tool calls
**Database**: Add Conversation and Message models for persistence
