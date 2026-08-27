# SQL Exploration

These SQL commands were run against the real `tasks.db` database during Week 3 Stage 4.

`UPDATE tasks SET done = 1;` changed every row to completed. A fresh `GET /tasks` immediately showed every task as `"done": true` because the API reads from the same `tasks.db` file.

`DELETE FROM tasks WHERE done = 1;` removed those rows. A fresh `GET /tasks` returned an empty array until the server was restarted, which recreated the three seed tasks because the table was empty.
