const express = require("express");

const app = express();
const PORT = 3000;

const tasks = [
  { id: 1, title: "Learn Express basics", done: true },
  { id: 2, title: "Build a CRUD API", done: false },
  { id: 3, title: "Document the endpoints", done: false },
];

function findTaskById(id) {
  return tasks.find((task) => task.id === Number(id));
}

app.get("/", (req, res) => {
  res.json({
    name: "Task API",
    version: "1.0",
    endpoints: ["/tasks"],
  });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/tasks", (req, res) => {
  res.json(tasks);
});

app.get("/tasks/:id", (req, res) => {
  const task = findTaskById(req.params.id);

  if (!task) {
    return res.status(404).json({ error: `Task ${req.params.id} not found` });
  }

  res.json(task);
});

app.listen(PORT, () => {
  console.log(`Task API is running on http://localhost:${PORT}`);
});
