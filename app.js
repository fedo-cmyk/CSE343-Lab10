const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const Todo = require("./models/Todo");

const app = express();

app.use(express.json());
app.use(
  cors({
    // Allow the deployed frontend. Locally CLIENT_URL is unset, so any origin works.
    origin: process.env.CLIENT_URL || "*",
  })
);

// Used only when MongoDB is not connected yet (for example in tests, or in a
// plain `docker run` without a database). The data lives in memory then.
let memoryTodos = [];

function dbConnected() {
  return mongoose.connection.readyState === 1;
}

app.get("/", (req, res) => {
  res.json({
    message: "CSE343 Lab 10 API is running",
    health: "/api/health",
    todos: "/api/todos",
  });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/todos", async (req, res) => {
  try {
    if (dbConnected()) {
      const todos = await Todo.find().sort({ createdAt: -1 });
      return res.json(todos);
    }
    return res.json(memoryTodos);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

app.post("/api/todos", async (req, res) => {
  const title = (req.body.title || req.body.text || "").trim();
  if (!title) {
    return res.status(400).json({ message: "title is required" });
  }
  try {
    if (dbConnected()) {
      const todo = await Todo.create({ title });
      return res.status(201).json(todo);
    }
    const todo = {
      _id: Date.now().toString(),
      title,
      done: false,
      createdAt: new Date().toISOString(),
    };
    memoryTodos.unshift(todo);
    return res.status(201).json(todo);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

app.put("/api/todos/:id", async (req, res) => {
  try {
    if (dbConnected()) {
      const todo = await Todo.findByIdAndUpdate(
        req.params.id,
        {
          title: req.body.title,
          done: req.body.done,
        },
        { new: true }
      );
      if (!todo) return res.status(404).json({ message: "Todo not found" });
      return res.json(todo);
    }
    const todo = memoryTodos.find((t) => t._id === req.params.id);
    if (!todo) return res.status(404).json({ message: "Todo not found" });
    if (req.body.title !== undefined) todo.title = req.body.title;
    if (req.body.done !== undefined) todo.done = req.body.done;
    return res.json(todo);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

app.delete("/api/todos/:id", async (req, res) => {
  try {
    if (dbConnected()) {
      const todo = await Todo.findByIdAndDelete(req.params.id);
      if (!todo) return res.status(404).json({ message: "Todo not found" });
      return res.json({ message: "Todo deleted" });
    }
    const before = memoryTodos.length;
    memoryTodos = memoryTodos.filter((t) => t._id !== req.params.id);
    if (memoryTodos.length === before) {
      return res.status(404).json({ message: "Todo not found" });
    }
    return res.json({ message: "Todo deleted" });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

module.exports = app;
