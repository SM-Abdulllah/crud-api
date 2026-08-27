const assert = require("node:assert/strict");

const baseUrl = process.env.BASE_URL || "http://localhost:3000";

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const text = await response.text();
  const contentType = response.headers.get("content-type") || "";
  let body = null;

  if (text && contentType.includes("application/json")) {
    body = JSON.parse(text);
  }

  return {
    body,
    response,
    status: response.status,
    text,
  };
}

function assertError(result, status) {
  assert.equal(result.status, status);
  assert.ok(result.body);
  assert.equal(typeof result.body.error, "string");
}

async function run() {
  let result = await request("/");
  assert.equal(result.status, 200);
  assert.equal(result.body.name, "Task API");

  result = await request("/health");
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { status: "ok" });

  result = await request("/tasks");
  assert.equal(result.status, 200);
  assert.ok(Array.isArray(result.body));

  result = await request("/tasks/1");
  assert.equal(result.status, 200);
  assert.equal(result.body.id, 1);

  result = await request("/tasks/999");
  assertError(result, 404);

  result = await request("/tasks", {
    method: "POST",
    body: JSON.stringify({}),
  });
  assertError(result, 400);

  result = await request("/tasks", {
    method: "POST",
    body: JSON.stringify({ title: "" }),
  });
  assertError(result, 400);

  result = await request("/tasks", {
    method: "POST",
    body: JSON.stringify({ title: "   " }),
  });
  assertError(result, 400);

  result = await request("/tasks", {
    method: "POST",
    body: JSON.stringify({ title: null }),
  });
  assertError(result, 400);

  result = await request("/tasks", {
    method: "POST",
    body: JSON.stringify({ title: 123 }),
  });
  assertError(result, 400);

  result = await request("/tasks", {
    method: "POST",
    body: JSON.stringify({ title: `Regression task ${Date.now()}` }),
  });
  assert.equal(result.status, 201);
  assert.equal(result.body.done, false);
  const taskId = result.body.id;

  result = await request(`/tasks/${taskId}`);
  assert.equal(result.status, 200);
  assert.equal(result.body.id, taskId);

  result = await request(`/tasks/${taskId}`, {
    method: "PUT",
    body: JSON.stringify({ title: "Updated regression task" }),
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.title, "Updated regression task");

  result = await request(`/tasks/${taskId}`, {
    method: "PUT",
    body: JSON.stringify({ done: true }),
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.done, true);

  result = await request(`/tasks/${taskId}`, {
    method: "PUT",
    body: JSON.stringify({
      title: "Updated title and done",
      done: false,
    }),
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.title, "Updated title and done");
  assert.equal(result.body.done, false);

  result = await request(`/tasks/${taskId}`, {
    method: "PUT",
    body: JSON.stringify({}),
  });
  assertError(result, 400);

  result = await request(`/tasks/${taskId}`, {
    method: "PUT",
    body: JSON.stringify({ title: "   " }),
  });
  assertError(result, 400);

  result = await request(`/tasks/${taskId}`, {
    method: "PUT",
    body: JSON.stringify({ done: "yes" }),
  });
  assertError(result, 400);

  result = await request("/tasks/999", {
    method: "PUT",
    body: JSON.stringify({ title: "Missing task" }),
  });
  assertError(result, 404);

  result = await request(`/tasks/${taskId}`, {
    method: "DELETE",
  });
  assert.equal(result.status, 204);
  assert.equal(result.text, "");

  result = await request(`/tasks/${taskId}`);
  assertError(result, 404);

  result = await request(`/tasks/${taskId}`, {
    method: "DELETE",
  });
  assertError(result, 404);

  result = await request("/docs");
  assert.equal(result.status, 200);
  assert.match(result.text, /swagger-ui|Task API Docs/i);

  console.log("Regression tests passed");
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
