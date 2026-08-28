# Task API

A small Express API for managing tasks and protecting routes with Supabase Auth. This is the same repository used across the FlyRank backend assignment progression, so the earlier work is preserved in the Git history instead of being split into separate repos.

## Assignment Progression

- A1: tasks were stored in an in-memory array.
- A2: tasks were moved to a local SQLite database.
- A3: tasks were moved to PostgreSQL and the API/database were containerized with Docker Compose.
- A4: Supabase Auth was added for signup, login, logout, and JWT-protected routes.

The current active version is A4. Task CRUD still uses PostgreSQL in Docker, and auth uses Supabase. The task routes remain public so the A1-A3 CRUD contract is still easy to test.

## Tech Stack

- Node.js
- Express
- PostgreSQL
- node-postgres (`pg`)
- Supabase Auth
- Docker / Docker Compose
- Swagger UI / OpenAPI

## Architecture

```text
Client
  |
  v
Express API routes
  |
  +--> Task routes
  |      |
  |      v
  |   Postgres task repository
  |      |
  |      v
  |   PostgreSQL container
  |
  +--> Auth routes
         |
         v
      Supabase Auth
```

Protected route flow:

```text
Client logs in through /auth/login
  |
  v
Supabase returns an access token
  |
  v
Client sends Authorization: Bearer <ACCESS_TOKEN>
  |
  v
Express auth middleware calls supabase.auth.getUser(token)
  |
  v
Protected route returns data for the verified user
```

## Clean Setup

```bash
git clone https://github.com/SM-Abdulllah/crud-api.git
cd crud-api
cp .env.example .env
```

On Windows Command Prompt:

```cmd
copy .env.example .env
```

Fill in the Supabase values in `.env`, then start the stack:

```bash
docker compose up --build
```

API:
http://localhost:3000

Swagger:
http://localhost:3000/docs

Supabase Auth should have the email provider enabled. If email confirmation is required in the Supabase project, confirm the test user before logging in.

## Environment Variables

The real `.env` file is local and git-ignored. `.env.example` is committed with placeholders only.

| Variable | Purpose |
| --- | --- |
| `PORT` | API port. Defaults to `3000`. |
| `DATABASE_URL` | Direct local Node connection string. Compose overrides the API connection to use `db:5432`. |
| `POSTGRES_USER` | PostgreSQL username for the Docker database. |
| `POSTGRES_PASSWORD` | Local development PostgreSQL password. |
| `POSTGRES_DB` | PostgreSQL database name. |
| `POSTGRES_PORT` | Host port published for local database access. This project defaults to `15432` to avoid common local Postgres conflicts. |
| `SUPABASE_URL` | Supabase project URL. |
| `SUPABASE_KEY` | Supabase anon public key. Do not use a service-role key in this app. |

## Endpoints

| Method | Endpoint | Auth | Description | Success Status |
| --- | --- | --- | --- | --- |
| GET | `/` | No | Show API information | 200 |
| GET | `/health` | No | Check server health | 200 |
| GET | `/docs` | No | Open Swagger UI | 200 |
| POST | `/auth/signup` | No | Create a Supabase Auth user | 201 |
| POST | `/auth/login` | No | Log in and receive Supabase tokens | 200 |
| POST | `/auth/logout` | Bearer token | Log out the current Supabase session | 204 |
| GET | `/public/info` | No | Return public information | 200 |
| GET | `/protected/profile` | Bearer token | Return the verified user's profile | 200 |
| GET | `/protected/dashboard` | Bearer token | Return protected dashboard data | 200 |
| GET | `/tasks` | No | List all tasks | 200 |
| GET | `/tasks/:id` | No | Get one task by id | 200 |
| POST | `/tasks` | No | Create a new task | 201 |
| PUT | `/tasks/:id` | No | Update a task title, done value, or both | 200 |
| DELETE | `/tasks/:id` | No | Delete a task | 204 |

Validation errors return `400` with a JSON `error` message. Missing or invalid bearer tokens return `401`. Unknown task IDs return `404`. Successful delete and logout requests return `204` with an empty response body.

## Auth Examples

Sign up:

```bash
curl -i -X POST http://localhost:3000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"student@example.com","password":"password123"}'
```

Log in:

```bash
curl -i -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@example.com","password":"password123"}'
```

Successful login returns:

```json
{
  "access_token": "<ACCESS_TOKEN>",
  "refresh_token": "<REFRESH_TOKEN>"
}
```

Use the access token on protected routes:

```bash
curl -i http://localhost:3000/protected/profile \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

```bash
curl -i http://localhost:3000/protected/dashboard \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

Log out:

```bash
curl -i -X POST http://localhost:3000/auth/logout \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

## Task Database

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

## Docker Persistence Check

The A3 persistence check used the named Docker volume `taskdata`.

1. Started with the seeded task rows.
2. Created a task through the API.
3. Verified the same row in PostgreSQL with `psql`.
4. Ran `docker compose down`.
5. Ran `docker compose up -d`.
6. Called the task by id and received the same row.
7. Checked PostgreSQL again and confirmed the row count persisted.

The row survived because `docker compose down` removes containers but keeps the named `taskdata` volume.

## Security Notes

- The Express API never stores auth passwords in PostgreSQL.
- Supabase handles account creation, password hashing, login, tokens, and logout.
- Protected routes verify the bearer token with `supabase.auth.getUser(token)` before returning data.
- The app uses the Supabase anon public key only. No service-role key is needed or committed.
- `.env` is ignored by Git, and `.env.example` contains placeholders only.
- Supabase access JWTs can remain valid until they expire after logout, which is normal JWT behavior. Logout revokes the session/refresh token on the Supabase side.

## Swagger UI

Swagger UI is available at `/docs` and documents the CRUD, auth, public, and protected endpoints. Protected routes include the bearer auth lock and can be tested through the Authorize button.

![Swagger UI with bearer auth](docs/swagger-auth.png)

## PostgreSQL Data Evidence

The image below was generated from live `psql` output during the Docker/Postgres verification.

![PostgreSQL data evidence](docs/postgres-data.png)

The same output is also saved in `docs/postgres-data.txt`.

## Useful Commands

```bash
docker compose config
docker compose ps
docker compose exec db pg_isready -U postgres -d tasks
docker compose exec db psql -U postgres -d tasks -c "SELECT * FROM tasks;"
npm test
```

The required A4 stages are also visible in the Git history:

```bash
git log --oneline
```
