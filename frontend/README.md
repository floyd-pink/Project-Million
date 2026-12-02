# Frontend

The Next.js frontend runs at http://localhost:5137 and calls the NestJS API at http://localhost:3000.

See the [root README](../README.md) for Docker setup, local development, demo accounts, and known limitations.

For a local frontend run, copy `.env.example` to `.env.local`, run `pnpm install`, then run `pnpm dev` from this directory. The backend and its PostgreSQL/Redis dependencies must be running.
