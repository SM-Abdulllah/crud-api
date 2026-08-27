# Task API

A small CRUD API for managing a to-do list. It stores tasks in memory, so you can create, read, update, and delete tasks while the server is running.

## Tech Stack

- Node.js
- Express
- Swagger UI / OpenAPI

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

## Endpoints

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| GET | `/` | Show API information | 200 |
| GET | `/health` | Check server health | 200 |
| GET | `/tasks` | List all tasks | 200 |
| GET | `/tasks/:id` | Get one task by id | 200 |
| POST | `/tasks` | Create a new task | 201 |
| PUT | `/tasks/:id` | Update a task title, done value, or both | 200 |
| DELETE | `/tasks/:id` | Delete a task | 204 |

## Example Task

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

Actual output from the running application:

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 51
ETag: W/"33-3oxX/lmnlLEYtTkLFbs+TXLSipw"
Date: Thu, 27 Aug 2026 22:09:04 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"Learn Express basics","done":true}
```

## Swagger UI

Swagger UI documents every endpoint and lets you test the full CRUD cycle with the "Try it out" button.

![Swagger UI](docs/swagger-ui.png)

## In-memory Behavior

Tasks are stored only in a JavaScript array inside `server.js`. Any tasks created, updated, or deleted while the API is running disappear when the server restarts, and the original three example tasks are loaded again.
