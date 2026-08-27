const { Pool } = require("pg");

const seedTasks = [
  { title: "Learn Express basics", done: true },
  { title: "Build a CRUD API", done: false },
  { title: "Document the endpoints", done: false },
];

let pool;

function createPool() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is required to connect to PostgreSQL");
  }

  return new Pool({ connectionString });
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connectWithRetry(maxAttempts = 10) {
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await pool.query("SELECT 1");
      return;
    } catch (error) {
      lastError = error;
      console.log(`Waiting for PostgreSQL (${attempt}/${maxAttempts})`);
      await wait(1000);
    }
  }

  throw lastError;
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

function normalizeTaskId(id) {
  const taskId = Number(id);

  if (!Number.isInteger(taskId) || taskId < 1) {
    return null;
  }

  return taskId;
}

async function initializeDatabase() {
  pool = createPool();
  await connectWithRetry();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      done BOOLEAN NOT NULL DEFAULT FALSE
    )
  `);

  const result = await pool.query("SELECT COUNT(*)::int AS count FROM tasks");

  if (result.rows[0].count === 0) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      for (const task of seedTasks) {
        await client.query("INSERT INTO tasks (title, done) VALUES ($1, $2)", [
          task.title,
          task.done,
        ]);
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

async function getAllTasks() {
  const result = await pool.query("SELECT * FROM tasks ORDER BY id");
  return result.rows.map(mapTaskRow);
}

async function getTaskById(id) {
  const taskId = normalizeTaskId(id);

  if (!taskId) {
    return null;
  }

  const result = await pool.query("SELECT * FROM tasks WHERE id = $1", [
    taskId,
  ]);

  return mapTaskRow(result.rows[0]);
}

async function createTask(title) {
  const result = await pool.query(
    "INSERT INTO tasks (title, done) VALUES ($1, $2) RETURNING *",
    [title, false]
  );

  return mapTaskRow(result.rows[0]);
}

async function updateTask(id, updates) {
  const taskId = normalizeTaskId(id);

  if (!taskId) {
    return null;
  }

  const result = await pool.query(
    "UPDATE tasks SET title = $1, done = $2 WHERE id = $3 RETURNING *",
    [updates.title, updates.done, taskId]
  );

  return mapTaskRow(result.rows[0]);
}

async function deleteTask(id) {
  const taskId = normalizeTaskId(id);

  if (!taskId) {
    return false;
  }

  const result = await pool.query(
    "DELETE FROM tasks WHERE id = $1 RETURNING id",
    [taskId]
  );

  return result.rowCount > 0;
}

module.exports = {
  createTask,
  deleteTask,
  getAllTasks,
  getTaskById,
  initializeDatabase,
  mapTaskRow,
  updateTask,
};
