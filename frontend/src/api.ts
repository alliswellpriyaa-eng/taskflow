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

export const breakdownTask = (title: string) =>
  request<string[]>("/ai/breakdown", { method: "POST", body: JSON.stringify({ title }) });

export async function streamChat(message:string,onChunk:(text:string)=>void){
  const res = await fetch(`${API}/ai/chat`,{
    method: "POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({message})
  });
  if(!res.ok || !res.body) throw new Error (`${res.status} ${res.statusText}`)
    const reader = res.body.getReader();
  const decoder = new TextDecoder();
  while(true){
  const {done, value} = await reader.read();
  if(done) break;
  onChunk(decoder.decode(value,{stream:true}))
}
}