const express = require("express");
const swaggerUi = require("swagger-ui-express");
const openapi = require("./openapi.json");

const app = express();
const PORT = 3000;

app.use(express.json());

const swaggerHtml = swaggerUi
  .generateHTML(openapi, { customCss: "", customSiteTitle: "Task API Docs" })
  .replaceAll('href="./', 'href="/docs/')
  .replaceAll('src="./', 'src="/docs/');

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

function findTaskIndexById(id) {
  return tasks.findIndex((task) => task.id === Number(id));
}

function getNextTaskId() {
  return tasks.length === 0 ? 1 : Math.max(...tasks.map((task) => task.id)) + 1;
}

function validateTaskUpdate(body) {
  if (!body || Object.keys(body).length === 0) {
    return "Request body must include title or done";
  }

  const hasTitle = Object.prototype.hasOwnProperty.call(body, "title");
  const hasDone = Object.prototype.hasOwnProperty.call(body, "done");

  if (!hasTitle && !hasDone) {
    return "Request body must include title or done";
  }

  if (hasTitle && !isValidTitle(body.title)) {
    return "Title must be a non-empty string";
  }

  if (hasDone && typeof body.done !== "boolean") {
    return "Done must be true or false";
  }

  return null;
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

app.get(["/docs", "/docs/"], (req, res) => {
  res.send(swaggerHtml);
});

app.use("/docs", swaggerUi.serve);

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

app.put("/tasks/:id", (req, res) => {
  const task = findTaskById(req.params.id);

  if (!task) {
    return res.status(404).json({ error: `Task ${req.params.id} not found` });
  }

  const validationError = validateTaskUpdate(req.body);

  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  if (Object.prototype.hasOwnProperty.call(req.body, "title")) {
    task.title = req.body.title.trim();
  }

  if (Object.prototype.hasOwnProperty.call(req.body, "done")) {
    task.done = req.body.done;
  }

  res.json(task);
});

app.delete("/tasks/:id", (req, res) => {
  const taskIndex = findTaskIndexById(req.params.id);

  if (taskIndex === -1) {
    return res.status(404).json({ error: `Task ${req.params.id} not found` });
  }

  tasks.splice(taskIndex, 1);
  res.status(204).send();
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
