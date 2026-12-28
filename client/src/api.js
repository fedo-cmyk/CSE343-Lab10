const API = import.meta.env.VITE_API_URL || "";

export async function getHealth() {
  const res = await fetch(`${API}/api/health`);
  return res.json();
}

export async function getTodos() {
  const res = await fetch(`${API}/api/todos`);
  return res.json();
}

export async function createTodo(title) {
  const res = await fetch(`${API}/api/todos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  return res.json();
}

export async function toggleTodo(todo) {
  const res = await fetch(`${API}/api/todos/${todo._id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ done: !todo.done }),
  });
  return res.json();
}

export async function deleteTodo(id) {
  const res = await fetch(`${API}/api/todos/${id}`, { method: "DELETE" });
  return res.json();
}
