from uuid import uuid4
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
from google.genai import errors, types
from dotenv import load_dotenv
from fastapi.responses import StreamingResponse

load_dotenv()            # reads backend/.env
client = genai.Client()  # uses GEMINI_API_KEY automatically
MODEL = "gemini-3.5-flash-lite"
app = FastAPI()


# Allow the React app (port 5173) to call this API (port 8000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class TaskIn(BaseModel):
    title: str
    done: bool = False

class Task(TaskIn):
    id: str

tasks: dict[str, Task] = {}  # in-memory storage for now

@app.get("/")
def root():
    return {"message": "TaskFlow API is running"}

@app.get("/tasks")
def list_tasks() -> list[Task]:
    return list(tasks.values())

@app.post("/tasks", status_code=201)
def create_task(body: TaskIn) -> Task:
    task = Task(id=str(uuid4()), **body.model_dump())
    tasks[task.id] = task
    return task

@app.patch("/tasks/{task_id}")
def toggle_task(task_id: str) -> Task:
    if task_id not in tasks:
        raise HTTPException(404, "Task not found")
    tasks[task_id].done = not tasks[task_id].done
    return tasks[task_id]

@app.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str):
    tasks.pop(task_id, None)

class BreakdownIn(BaseModel):
    title: str

BREAKDOWN_PROMPT = (
    "You help people plan their work. Break the user's task into 3 to 6 short, "
    "concrete subtasks, each under 10 words."
)

@app.post("/ai/breakdown")
def breakdown(body: BreakdownIn) -> list[str]:
    try:
        response = client.models.generate_content(
            model=MODEL,
            contents=body.title,
            config=types.GenerateContentConfig(
                system_instruction=BREAKDOWN_PROMPT,
                response_mime_type="application/json",  # JSON mode
                response_schema=list[str],              # must be a list of strings
                max_output_tokens=500,
            ),
        )
    except errors.APIError as e:
        raise HTTPException(502, f"AI request failed: {e.message}")

    steps = response.parsed
    if not isinstance(steps, list) or not all(isinstance(s, str) for s in steps):
        raise HTTPException(502, "AI returned an unexpected format")

    return steps[:6]

    try:
        msg = client.messages.create(
            model=MODEL,
            max_tokens=500,
            system=BREAKDOWN_PROMPT,
            messages=[{"role": "user", "content": body.title}],
        )
    except APIError as e:
        raise HTTPException(502, f"AI request failed: {e}")

    text = msg.content[0].text.strip()
    # Models sometimes wrap JSON in ```json ... ``` fences; remove them
    if text.startswith("```"):
        text = text.strip("`").removeprefix("json").strip()

    try:
        steps = json.loads(text)
    except json.JSONDecodeError:
        raise HTTPException(502, "AI returned invalid JSON")

    if not isinstance(steps, list) or not all(isinstance(s, str) for s in steps):
        raise HTTPException(502, "AI returned an unexpected format")

    return steps[:6]
    class ChatIn(BaseModel):
            message: str

CHAT_PROMPT = (
    "You are TaskFlow's assistant. Help the user plan and prioritize their tasks. "
    "Be concise and practical. Use the task list you are given."
)

def task_context() -> str:
    """Turn the current tasks into text the AI can read."""
    if not tasks:
        return "The user has no tasks yet."
    lines = [f"- [{'x' if t.done else ' '}] {t.title}" for t in tasks.values()]
    return "Current tasks:\n" + "\n".join(lines)

@app.post("/ai/chat")
def chat(body: ChatIn):
    def generate():
        try:
            stream = client.models.generate_content_stream(
                model=MODEL,
                contents=f"{task_context()}\n\nUser: {body.message}",
                config=types.GenerateContentConfig(
                    system_instruction=CHAT_PROMPT,
                    max_output_tokens=800,
                ),
            )
            for chunk in stream:
                if chunk.text:
                    yield chunk.text      # send each piece as soon as it arrives
        except errors.APIError as e:
            yield f"\n[Error: {e.message}]"

    return StreamingResponse(generate(), media_type="text/plain; charset=utf-8")