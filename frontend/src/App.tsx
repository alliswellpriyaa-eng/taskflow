import { useEffect, useState } from "react";
import {
  breakdownTask,
  createTask,
  deleteTask,
  getTasks,
  streamChat,
  updateTask,
  type Task,
} from "./api";

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [suggestions, setSuggestions] = useState<{
    forTask: string;
    steps: string[];
  } | null>(null);
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);

  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState("");
  const [chatting, setChatting] = useState(false);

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

  async function handleBreakdown(task: Task) {
    setAiLoadingId(task.id);
    setError(null);
    try {
      const steps = await breakdownTask(task.title);
      setSuggestions({ forTask: task.title, steps });
    } catch {
      setError("AI couldn't break down this task. Try again.");
    } finally {
      setAiLoadingId(null);
    }
  }

  async function handleAddAll() {
    if (!suggestions) return;
    try {
      const created: Task[] = [];
      for (const step of suggestions.steps) {
        created.push(await createTask(step)); // one by one, to keep the order
      }
      setTasks((prev) => [...prev, ...created]);
      setSuggestions(null);
    } catch {
      setError("Could not add the subtasks.");
    }
  }

  async function handleAsk() {
    const q = question.trim();
    if (!q || chatting) return;
    setReply("");
    setChatting(true);
    try {
      await streamChat(q, (text) => setReply((r) => r + text));
      setQuestion("");
    } catch {
      setReply("Couldn't reach the assistant. Is the backend running?");
    } finally {
      setChatting(false);
    }
  }

  const remaining = tasks.filter((t) => !t.done).length;
  const progress = tasks.length
    ? Math.round(((tasks.length - remaining) / tasks.length) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 py-10 text-slate-800">
      <main className="mx-auto max-w-xl space-y-6 px-4">
        <header>
          <h1 className="text-3xl font-bold tracking-tight">TaskFlow</h1>
          <p className="mt-1 text-sm text-slate-500">
            Plan your work, with a little help from AI.
          </p>
        </header>

        {/* Tasks card */}
        <section
          aria-labelledby="tasks-heading"
          className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
        >
          <h2 id="tasks-heading" className="sr-only">
            Tasks
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAdd();
            }}
            className="flex gap-2"
          >
            <label htmlFor="new-task" className="sr-only">
              New task
            </label>
            <input
              id="new-task"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What do you need to do?"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
            <button
              type="submit"
              disabled={!title.trim()}
              className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add
            </button>
          </form>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          {loading && <p className="mt-4 text-sm text-slate-500">Loading…</p>}

          {!loading && tasks.length === 0 && !error && (
            <p className="mt-6 text-center text-sm text-slate-500">
              No tasks yet. Add one above.
            </p>
          )}

          {tasks.length > 0 && (
            <div className="mt-6">
              <div className="mb-1 flex justify-between text-xs text-slate-500">
                <span>
                  {remaining} of {tasks.length} remaining
                </span>
                <span>{progress}% done</span>
              </div>
              <div
                role="progressbar"
                aria-label="Progress"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2 overflow-hidden rounded-full bg-slate-100"
              >
                {/* width changes at runtime, so this one stays an inline style */}
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {suggestions && (
            <section
              aria-label="AI suggestions"
              className="mt-6 rounded-xl border border-violet-200 bg-violet-50 p-4"
            >
              <p className="text-sm font-semibold text-violet-800">
                ✨ Suggested subtasks for "{suggestions.forTask}"
              </p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-violet-900">
                {suggestions.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={handleAddAll}
                  className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700"
                >
                  Add all
                </button>
                <button
                  onClick={() => setSuggestions(null)}
                  className="rounded-lg px-3 py-1.5 text-sm text-violet-700 hover:bg-violet-100"
                >
                  Dismiss
                </button>
              </div>
            </section>
          )}

          <ul className="mt-4 divide-y divide-slate-100">
            {tasks.map((task) => (
              <li key={task.id} className="flex items-center gap-3 py-3">
                <input
                  type="checkbox"
                  id={`task-${task.id}`}
                  checked={task.done}
                  onChange={() => handleToggle(task)}
                  className="h-4 w-4 accent-blue-600"
                />
                <label
                  htmlFor={`task-${task.id}`}
                  className={`flex-1 cursor-pointer ${task.done ? "text-slate-400 line-through" : ""}`}
                >
                  {task.title}
                </label>
                <button
                  onClick={() => handleBreakdown(task)}
                  disabled={aiLoadingId !== null}
                  aria-label={`Break down ${task.title} with AI`}
                  className="rounded-md px-2 py-1 text-sm text-violet-600 hover:bg-violet-50 disabled:opacity-40"
                >
                  {aiLoadingId === task.id ? "…" : "✨"}
                </button>
                <button
                  onClick={() => handleDelete(task.id)}
                  aria-label={`Delete ${task.title}`}
                  className="rounded-md px-2 py-1 text-sm text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Chat card */}
        <section
          aria-labelledby="chat-heading"
          className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
        >
          <h2 id="chat-heading" className="text-lg font-semibold">
            ✨ Ask TaskFlow AI
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            It can see your current tasks.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
            className="mt-4 flex gap-2"
          >
            <label htmlFor="ask" className="sr-only">
              Ask about your tasks
            </label>
            <input
              id="ask"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What should I do first?"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200"
            />
            <button
              type="submit"
              disabled={chatting || !question.trim()}
              className="rounded-lg bg-violet-600 px-4 py-2 font-medium text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {chatting ? "Thinking…" : "Ask"}
            </button>
          </form>

          {/* Always rendered so screen readers announce new text as it streams in */}
          <div aria-live="polite">
            {reply && (
              <div className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                {reply}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
