require("dotenv").config({ quiet: true });

const express = require("express");
const Database = require("better-sqlite3");
const swaggerUi = require("swagger-ui-express");
const openapi = require("./openapi.json");
const {
  getAllTasks,
  getTaskById: getPostgresTaskById,
  initializeDatabase,
} = require("./repository/postgresTaskRepository");

const app = express();
const PORT = 3000;

app.use(express.json());

const swaggerHtml = swaggerUi
  .generateHTML(openapi, { customCss: "", customSiteTitle: "Task API Docs" })
  .replaceAll('href="./', 'href="/docs/')
  .replaceAll('src="./', 'src="/docs/');

const db = new Database("tasks.db");

const seedTasks = [
  { title: "Learn Express basics", done: true },
  { title: "Build a CRUD API", done: false },
  { title: "Document the endpoints", done: false },
];

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0
  )
`);

const taskCount = db.prepare("SELECT COUNT(*) AS count FROM tasks").get().count;

if (taskCount === 0) {
  const insertTask = db.prepare("INSERT INTO tasks (title, done) VALUES (?, ?)");
  const seedDatabase = db.transaction((tasksToSeed) => {
    for (const task of tasksToSeed) {
      insertTask.run(task.title, task.done ? 1 : 0);
    }
  });

  seedDatabase(seedTasks);
}

function mapTaskRow(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    title: row.title,
    done: Boolean(row.done),
  };
}

function findTaskById(id) {
  return mapTaskRow(
    db.prepare("SELECT * FROM tasks WHERE id = ?").get(Number(id))
  );
}

function isValidTitle(title) {
  return typeof title === "string" && title.trim().length > 0;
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

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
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

app.get(
  "/tasks",
  asyncHandler(async (req, res) => {
    const tasks = await getAllTasks();
    res.json(tasks);
  })
);

app.get(
  "/tasks/:id",
  asyncHandler(async (req, res) => {
    const task = await getPostgresTaskById(req.params.id);

    if (!task) {
      return res.status(404).json({ error: "Task not found" });
    }

    res.json(task);
  })
);

app.post("/tasks", (req, res) => {
  const { title } = req.body;

  if (!isValidTitle(title)) {
    return res.status(400).json({ error: "Title is required" });
  }

  const result = db
    .prepare("INSERT INTO tasks (title, done) VALUES (?, ?)")
    .run(title.trim(), 0);

  const task = findTaskById(result.lastInsertRowid);
  res.status(201).json(task);
});

app.put("/tasks/:id", (req, res) => {
  const task = findTaskById(req.params.id);

  if (!task) {
    return res.status(404).json({ error: "Task not found" });
  }

  const validationError = validateTaskUpdate(req.body);

  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const nextTitle = Object.prototype.hasOwnProperty.call(req.body, "title")
    ? req.body.title.trim()
    : task.title;
  const nextDone = Object.prototype.hasOwnProperty.call(req.body, "done")
    ? req.body.done
    : task.done;

  db.prepare("UPDATE tasks SET title = ?, done = ? WHERE id = ?").run(
    nextTitle,
    nextDone ? 1 : 0,
    task.id
  );

  res.json(findTaskById(task.id));
});

app.delete("/tasks/:id", (req, res) => {
  const result = db
    .prepare("DELETE FROM tasks WHERE id = ?")
    .run(Number(req.params.id));

  if (result.changes === 0) {
    return res.status(404).json({ error: "Task not found" });
  }

  res.status(204).send();
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Request body must be valid JSON" });
  }

  next(err);
});

async function start() {
  await initializeDatabase();

  app.listen(PORT, () => {
    console.log(`Task API is running on http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("Failed to start Task API:", error.message);
  process.exit(1);
});
