# Task API

A small CRUD API for managing a to-do list. Week 3 changed the storage from memory to SQLite, while keeping the same API endpoints and response shapes from Assignment 1.

Before:
`Client -> API -> in-memory array`

Now:
`Client -> API -> SQLite database`

## Tech Stack

- Node.js
- Express
- better-sqlite3
- SQLite
- Swagger UI / OpenAPI

## Why SQLite

SQLite is lightweight and stores the whole database in one file. It does not need a separate database server, so setup stays simple for this learning project. Unlike the old in-memory array, SQLite keeps the tasks after the Node app is stopped and started again.

## Database

Database file:
`tasks.db`

The app creates `tasks.db` automatically the first time it runs. It also creates the `tasks` table automatically and seeds three example tasks only when the table is empty.

`tasks.db` is git-ignored on purpose, so every fresh clone creates its own local database file.

## Installation

```bash
git clone https://github.com/SM-Abdulllah/crud-api.git
cd crud-api
npm install
```

## Run

```bash
npm start
```

Server:
http://localhost:3000

Swagger:
http://localhost:3000/docs

## A3 Stage 0: Postgres in Docker

The first containerized database check used the official Postgres image with a named Docker volume:

```bash
docker run --name taskdb -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=tasks -p 5432:5432 -v taskdata:/var/lib/postgresql/data -d postgres:16-alpine
```

`docker exec taskdb pg_isready -U postgres -d tasks` confirmed that Postgres was accepting connections on port 5432.

## Endpoints

The CRUD endpoint contract stayed the same as Assignment 1.

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| GET | `/` | Show API information | 200 |
| GET | `/health` | Check server health | 200 |
| GET | `/docs` | Open Swagger UI | 200 |
| GET | `/tasks` | List all tasks | 200 |
| GET | `/tasks/:id` | Get one task by id | 200 |
| POST | `/tasks` | Create a new task | 201 |
| PUT | `/tasks/:id` | Update a task title, done value, or both | 200 |
| DELETE | `/tasks/:id` | Delete a task | 204 |

## Example Task

The API returns `done` as a normal JSON boolean, even though SQLite stores it as `0` or `1`.

```json
{
  "id": 1,
  "title": "Learn Express basics",
  "done": true
}
```

## Example curl

Request:

```bash
curl -i http://localhost:3000/tasks/1
```

Actual output from the SQLite-backed application:

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 51
ETag: W/"33-3oxX/lmnlLEYtTkLFbs+TXLSipw"
Date: Thu, 27 Aug 2026 22:58:19 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"Learn Express basics","done":true}
```

## SQL Example

This query was run during the Stage 4 SQL exploration:

```sql
SELECT * FROM tasks WHERE done = 1;
```

It returned completed tasks from the real `tasks.db` file. Running `UPDATE tasks SET done = 1;` changed all rows to completed, and `GET /tasks` immediately showed every task with `"done": true`.

## Swagger UI

Swagger UI documents every endpoint and lets you test the full CRUD cycle with the "Try it out" button.

![Swagger UI](docs/swagger-ui.png)

## SQLite Database Viewer

The screenshot below shows `tasks.db` opened in sqlite-web, a SQLite database browser.

![SQLite database in sqlite-web](docs/db-browser.png)

## Persistence Behavior

Tasks are stored in SQLite instead of a JavaScript array. If you create or update a task, stop the server, and start it again, the task is still there because it was saved in `tasks.db`.
