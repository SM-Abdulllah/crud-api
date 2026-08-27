const express = require("express");

const app = express();
const PORT = 3000;

app.use(express.json());

const tasks = [
  { id: 1, title: "Learn Express basics", done: true },
  { id: 2, title: "Build a CRUD API", done: false },
  { id: 3, title: "Document the endpoints", done: false },
];

function findTaskById(id) {
  return tasks.find((task) => task.id === Number(id));
}

function isValidTitle(title) {
  return typeof title === "string" && title.trim().length > 0;
}

function getNextTaskId() {
  return tasks.length === 0 ? 1 : Math.max(...tasks.map((task) => task.id)) + 1;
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

app.post("/tasks", (req, res) => {
  const { title } = req.body;

  if (!isValidTitle(title)) {
    return res.status(400).json({ error: "Title is required" });
  }

  const task = {
    id: getNextTaskId(),
    title: title.trim(),
    done: false,
  };

  tasks.push(task);
  res.status(201).json(task);
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Request body must be valid JSON" });
  }

  next(err);
});

app.listen(PORT, () => {
  console.log(`Task API is running on http://localhost:${PORT}`);
});
