const API = "http://localhost:8000";

export type Task = { id: string; title: string; done: boolean };
async function request<T>(path:string,options?:RequestInit):Promise<T>{
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.status === 204 ? (undefined as T) : res.json();
}
export const getTasks = () => request<Task[]>("/tasks");
export const createTask = (title: string) =>
  request<Task>("/tasks", { method: "POST", body: JSON.stringify({ title }) });

export const updateTask = (id: string, changes: Partial<Omit<Task, "id">>) =>
  request<Task>(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(changes) });

export const deleteTask = (id: string) =>
  request<void>(`/tasks/${id}`, { method: "DELETE" });