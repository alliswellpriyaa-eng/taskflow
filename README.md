# TaskFlow ✨

A full-stack task manager with AI features, built with **React + TypeScript** and **Python + FastAPI**, using the **Google Gemini API**.

I'm building TaskFlow week by week to learn AI engineering, growing it from a to-do app into an AI agent that manages tasks through chat.

![AI task breakdown with human approval](docs/Taskflow_2.png)

![Task list and AI chat](docs/Taskflow_1.png)

## Features

- **Task management:** add, complete and delete tasks through a REST API
- **✨ AI task breakdown:** splits a big task into 3–6 concrete subtasks using structured output (JSON schema), with a **human-in-the-loop** review step (Add all / Dismiss)
- **Streaming AI chat:** ask "What should I do first?" and get an answer that streams in word by word, based on your current task list
- **Accessible UI:** labelled controls, screen-reader-only text, an ARIA progress bar and a live region for streamed replies

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Python, FastAPI, Pydantic, uv |
| AI | Google Gemini API (`google-genai` SDK) |

## Architecture

```mermaid
flowchart LR
    A[React frontend<br/>localhost:5173] -- HTTP + JSON --> B[FastAPI backend<br/>localhost:8000]
    B -- API key + prompt --> C[Gemini API]
    D[backend/.env<br/>secret API key] --> B
```

The browser never sees the API key: React calls the FastAPI backend, and only the backend calls Gemini.

## Getting started

### Prerequisites
- Node.js 20+
- [uv](https://docs.astral.sh/uv/) (Python package manager)
- A free Gemini API key from [Google AI Studio](https://aistudio.google.com)

### Backend
```bash
cd backend
cp .env.example .env        # then add your GEMINI_API_KEY
uv sync
uv run uvicorn main:app --reload --port 8000
```
API docs: http://localhost:8000/docs

### Frontend
```bash
cd frontend
npm install
npm run dev
```
App: http://localhost:5173

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/tasks` | List all tasks |
| POST | `/tasks` | Create a task |
| PATCH | `/tasks/{id}` | Update a task's title or done status |
| DELETE | `/tasks/{id}` | Delete a task |
| POST | `/ai/breakdown` | Get AI-suggested subtasks for a task |
| POST | `/ai/chat` | Stream an AI answer about your tasks |

## What I learned

- Building a REST API with FastAPI and validating data with Pydantic
- Keeping API keys on the server and out of Git
- Getting reliable structured output from an LLM with a JSON schema, and validating it anyway
- Streaming responses end to end: Python generators → `StreamingResponse` → `ReadableStream` in React
- Designing AI features with a human approval step

## Roadmap

- [x] Week 1: Task API, React UI, AI breakdown, streaming chat
- [ ] Week 2: AI agent with **tool use**, so the assistant can create and complete tasks itself
- [ ] Week 3: **MCP server**, so other AI tools can manage TaskFlow tasks
- [ ] Week 4: **RAG**: create tasks from uploaded notes or job descriptions
- [ ] Later: database storage, dashboard with charts and AI weekly summary

## Notes

Tasks are stored in memory for now, so they reset when the backend restarts. A database is on the roadmap.
