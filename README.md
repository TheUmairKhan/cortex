# Cortex

> Internal AI assistant for team operations & insights

![Cortex](./Cortex.png)

## What is Cortex?

Cortex is an internal AI-powered operations assistant built on Anthropic's Claude. It lets team members ask natural language questions about their organization — incidents, budgets, deployments, team members, projects, and customer satisfaction — and get real-time, data-backed answers.

Under the hood, Cortex uses **Programmatic Tool Calling (PTC)** — a Claude API capability that lets the model autonomously decide which backend tools to invoke, in what order, and how to combine their results to answer a question. When you ask "which departments are over budget?", Claude doesn't guess — it calls `get_budgets`, analyzes the returned data, and synthesizes a precise answer. Tool calls and their results are surfaced in the UI in real time so you can see exactly how Claude reasoned through the answer.

## Features

- **Natural language queries** — ask operational questions in plain English
- **Real-time streaming** — responses stream token-by-token via Server-Sent Events
- **Tool execution visibility** — see exactly which tools Claude calls and what they return
- **Code execution display** — Claude-written code shown inline as it runs
- **Multi-conversation support** — manage and switch between multiple conversations
- **Persistent chat history** — conversations stored in SQLite, survive page refresh
- **Message editing** — edit any past message and regenerate from that point
- **Token usage tracking** — input/output token counts shown per message
- **Background notifications** — alerts when a non-active conversation gets a response

## Tech Stack

| Layer | Stack |
|-------|-------|
| Backend | FastAPI, SQLAlchemy, SQLite, Anthropic SDK |
| Frontend | React 19, Vite 7, Tailwind CSS 4, Radix UI |
| AI | Claude `claude-sonnet-4-5` with Programmatic Tool Calling |

## Available Tools

Claude can autonomously query any combination of these tools to answer your questions:

| Tool | Description |
|------|-------------|
| `get_team_members` | Employee records, filterable by department |
| `get_projects` | Project data, filterable by team |
| `get_incidents` | Incident reports, filterable by status and severity (P0–P3) |
| `get_budgets` | Department budget vs. spend with quarterly breakdown |
| `get_customer_feedback` | NPS scores and satisfaction trends per project |
| `get_deployments` | Deployment history, filterable by project and status |

## Getting Started

### Prerequisites
- Python 3.12+
- Node.js 18+
- [`uv`](https://github.com/astral-sh/uv) (Python package manager)
- An [Anthropic API key](https://console.anthropic.com/)

### Backend

```bash
cd backend
cp .env.example .env       # add your ANTHROPIC_API_KEY
uv sync
uv run uvicorn main:app --reload
```

Runs at `http://localhost:8000` — API docs at `http://localhost:8000/docs`

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Runs at `http://localhost:5173`

## Example Questions

- "Which departments are over budget?"
- "What projects have declining customer satisfaction?"
- "List engineers with unresolved P1+ incidents and their managers"
- "Which project has the worst incident-to-deployment ratio?"
- "Give me a summary of infrastructure issues this month"
