import { useEffect, useState } from "react";
import { createTask, deleteTask, getTasks, updateTask, type Task } from "./api";

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load tasks once when the page opens
  useEffect(() => {
    getTasks()
      .then(setTasks)
      .catch(() =>
        setError("Can't reach the API. Is the backend running on port 8000?"),
      )
      .finally(() => setLoading(false));
  }, []);

  async function handleAdd() {
    const trimmed = title.trim();
    if (!trimmed) return;
    try {
      const task = await createTask(trimmed);
      setTasks((prev) => [...prev, task]);
      setTitle("");
      setError(null);
    } catch {
      setError("Could not add the task.");
    }
  }

  async function handleToggle(task: Task) {
    try {
      const updated = await updateTask(task.id, { done: !task.done });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    } catch {
      setError("Could not update the task.");
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch {
      setError("Could not delete the task.");
    }
  }

  const remaining = tasks.filter((t) => !t.done).length;

  return (
    <main
      style={{
        maxWidth: 520,
        margin: "40px auto",
        padding: "0 16px",
        textAlign: "left",
      }}
    >
      <h1>TaskFlow</h1>∏
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAdd();
        }}
        style={{ display: "flex", gap: 8 }}
      >
        <label htmlFor="new-task" style={{ position: "absolute", left: -9999 }}>
          New task
        </label>
        <input
          id="new-task"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What do you need to do?"
          style={{ flex: 1, padding: 8 }}
        />
        <button type="submit">Add</button>
      </form>
      {error && (
        <p role="alert" style={{ color: "crimson" }}>
          {error}
        </p>
      )}
      {loading && <p>Loading…</p>}
      {!loading && tasks.length === 0 && !error && (
        <p>No tasks yet. Add one above.</p>
      )}
      <ul style={{ listStyle: "none", padding: 0 }}>
        {tasks.map((task) => (
          <li
            key={task.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 0",
            }}
          >
            <input
              type="checkbox"
              id={`task-${task.id}`}
              checked={task.done}
              onChange={() => handleToggle(task)}
            />
            <label
              htmlFor={`task-${task.id}`}
              style={{
                flex: 1,
                textDecoration: task.done ? "line-through" : "none",
              }}
            >
              {task.title}
            </label>
            <button
              onClick={() => handleDelete(task.id)}
              aria-label={`Delete ${task.title}`}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      {tasks.length > 0 && (
        <p>
          {remaining} of {tasks.length} remaining
        </p>
      )}
    </main>
  );
}
