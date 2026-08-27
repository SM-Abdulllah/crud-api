# Task API

A small CRUD API for managing tasks. This is the same repository used across the storage progression:

- A1: tasks were stored in an in-memory array.
- A2: tasks were stored in a local SQLite file.
- A3: tasks are stored in PostgreSQL running in Docker.

The API contract stayed the same while the storage backend changed. This version uses PostgreSQL as the active task database and Docker Compose to start the API and database together.

## Tech Stack

- Node.js
- Express
- PostgreSQL
- node-postgres (`pg`)
- Docker / Docker Compose
- Swagger UI / OpenAPI

## Architecture

This project is intentionally small and does not have a separate service layer yet. Database-specific code is isolated in the repository module.

```text
Client
  |
  v
Express API routes
  |
  v
Postgres task repository
  |
  v
PostgreSQL container
  |
  v
Docker volume: taskdata
```

The routes still handle the same validation and response shapes from A1/A2. The storage calls now go through `repository/postgresTaskRepository.js`.

## Clean Setup

```bash
git clone https://github.com/SM-Abdulllah/crud-api.git
cd crud-api
cp .env.example .env
docker compose up --build
```

On Windows Command Prompt, copy the environment file with:

```cmd
copy .env.example .env
```

After the first build, this also starts the stack:

```bash
docker compose up
```

API:
http://localhost:3000

Swagger:
http://localhost:3000/docs

## Environment Variables

The real `.env` file is local and git-ignored. `.env.example` is committed so a fresh clone knows which keys are needed.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Direct local Node connection string. Compose overrides the API connection to use `db:5432`. |
| `POSTGRES_USER` | PostgreSQL username for the Docker database. |
| `POSTGRES_PASSWORD` | Local development PostgreSQL password. |
| `POSTGRES_DB` | PostgreSQL database name. |
| `POSTGRES_PORT` | Host port published for local database access. This project defaults to `15432` to avoid common local Postgres conflicts. |

## Endpoints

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

Validation errors return `400` with a JSON `error` message. Unknown task IDs return `404` with a JSON `error` message. A successful delete returns `204` with an empty response body.

## Database

The app creates the `tasks` table automatically on startup:

```sql
CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  done BOOLEAN NOT NULL DEFAULT FALSE
);
```

It seeds these three starter tasks only when the table is empty:

```text
1. Learn Express basics
2. Build a CRUD API
3. Document the endpoints
```

Restarting the API does not duplicate seed data.

## Real curl Output

This was captured against the Docker Compose stack after a clean test volume was created:

```bash
curl -i http://localhost:3000/tasks
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 157
ETag: W/"9d-yNlHFzTfMn01eo82NWqhHYOi9HQ"
Date: Thu, 27 Aug 2026 23:52:14 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"id":1,"title":"Learn Express basics","done":true},{"id":2,"title":"Build a CRUD API","done":false},{"id":3,"title":"Document the endpoints","done":false}]
```

## Persistence Test

The persistence check used the named Docker volume `taskdata`.

1. Clean database row count before test: `3`.
2. Created task through the API:

```json
{"id":4,"title":"Persistence test task 20260828045232","done":false}
```

3. Verified the same row in PostgreSQL with `psql`.
4. Ran `docker compose down`.
5. Ran `docker compose up -d`.
6. Called `GET /tasks/4` and received the same row.
7. Checked PostgreSQL again and the row count was `4`.

The row survived because `docker compose down` removes containers but does not remove the named `taskdata` volume.

## PostgreSQL Data Evidence

The image below was generated from live `psql` output during verification.

![PostgreSQL data evidence](docs/postgres-data.png)

The same output is also saved in `docs/postgres-data.txt`.

## Swagger UI

Swagger UI is still available at `/docs` and documents the same CRUD endpoints.

![Swagger UI](docs/swagger-ui.png)

## Useful Commands

```bash
docker compose config
docker compose ps
docker compose exec db pg_isready -U postgres -d tasks
docker compose exec db psql -U postgres -d tasks -c "SELECT * FROM tasks;"
npm test
```
