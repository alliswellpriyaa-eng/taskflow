from uuid import uuid4
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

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