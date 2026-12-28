import { useEffect, useState } from "react";
import { getHealth, getTodos, createTodo, toggleTodo, deleteTodo } from "./api.js";

export default function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState("");
  const [health, setHealth] = useState("checking...");

  async function load() {
    try {
      const h = await getHealth();
      setHealth(h.status);
    } catch {
      setHealth("offline");
    }
    try {
      setTodos(await getTodos());
    } catch {
      setTodos([]);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onAdd(e) {
    e.preventDefault();
    if (!title.trim()) return;
    await createTodo(title.trim());
    setTitle("");
    load();
  }

  return (
    <main className="page">
      <h1>CSE343 Lab 10 — Todo App</h1>
      <p className="status">
        API health: <strong>{health}</strong>
      </p>

      <form onSubmit={onAdd} className="row">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New todo..."
        />
        <button type="submit">Add</button>
      </form>

      <ul className="list">
        {todos.map((todo) => (
          <li key={todo._id}>
            <label>
              <input
                type="checkbox"
                checked={!!todo.done}
                onChange={async () => {
                  await toggleTodo(todo);
                  load();
                }}
              />
              <span className={todo.done ? "done" : ""}>{todo.title}</span>
            </label>
            <button
              onClick={async () => {
                await deleteTodo(todo._id);
                load();
              }}
            >
              Delete
            </button>
          </li>
        ))}
        {todos.length === 0 && <li className="empty">No todos yet.</li>}
      </ul>
    </main>
  );
}
