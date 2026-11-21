# E-commerce API

Small e-commerce REST API. TypeScript, Express, InversifyJS, Knex + PostgreSQL, Jest.

## Setup

```bash
npm install
cp .env.example .env
docker compose up -d   # local Postgres
npm run dev            # http://localhost:3000/health
```

## Scripts

- `npm run dev` – run with reload
- `npm run build` / `npm start` – compile and run
- `npm test` – all tests (`test:unit`, `test:integration`)
- `npm run migrate` / `npm run migrate:make <name>` – database migrations

## Structure

```
src/
  config/        environment and database config
  common/        shared errors, middleware
  database/      Knex instance, migrations
  modules/       one folder per module (controller, service, repository)
  container.ts   dependency-injection bindings
  app.ts         builds the Express app
  server.ts      starts the server
tests/
  unit/
  integration/
```
