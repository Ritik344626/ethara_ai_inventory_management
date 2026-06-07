# Inventory & Order Management System

A production-oriented full-stack assessment project built with React, FastAPI,
PostgreSQL, and Docker Compose.

## Current milestone

The current project milestone includes:

- FastAPI application with versioned routes and health endpoints
- Typed environment configuration and async SQLAlchemy session management
- Alembic migrations applied automatically during backend startup
- Product CRUD API with database-backed SKU and inventory validation
- Customer CRUD API with database-backed unique email validation
- Order CRUD API with backend-calculated totals and stock reduction
- Responsive product list, search, create, edit, and delete workflows
- Responsive customer directory with search, create, and delete workflows
- Responsive order creation, history, details, and cancellation workflows
- Responsive React dashboard and module navigation
- Centralized frontend API client
- Production multi-stage frontend image using Nginx
- Non-root slim Python backend image
- PostgreSQL persistence through a named Docker volume
- Health-aware Docker Compose service startup
- Backend test and lint configuration

Deployment preparation is the next implementation milestone.

## Architecture

```text
.
├── backend/
│   ├── app/
│   │   ├── api/v1/       # Versioned FastAPI routes
│   │   ├── core/         # Environment and application settings
│   │   ├── db/           # SQLAlchemy engine and sessions
│   │   ├── models/       # Database models
│   │   └── schemas/      # Request and response schemas
│   ├── tests/
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   └── Dockerfile
└── docker-compose.yml
```

## Run with Docker

1. Create the local environment file:

   ```bash
   cp .env.example .env
   ```

2. Replace `change-me` in `.env` with a secure local password. Keep
   `POSTGRES_PASSWORD` and the password inside `DATABASE_URL` identical.

3. Build and run all services:

   ```bash
   docker compose up --build
   ```

4. Open the services:

   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - OpenAPI documentation: http://localhost:8000/docs

## Run without Docker

Start PostgreSQL and create the database configured in `backend/.env`, then:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --reload
```

In another terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## Planned implementation order

1. Pagination, filtering, and expanded test coverage
2. Deployment environment templates for Render and Vercel
3. Docker Hub backend image publishing
4. Render backend/database and Vercel frontend deployment
5. Final submission links and README screenshots
