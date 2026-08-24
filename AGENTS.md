# AGENTS.md

## Developer Commands
- `npm run dev`: Starts the development server with hot reload.
- `npm run build`: Compiles the project for production.
- `npm test`: Runs all tests. Use `npm test:unit` for unit tests only.

## Build and Test Workflow
1. `lint` (ESLint) → 2. `typecheck` (TypeScript) → 3. `test` (Jest)

## Monorepo Structure
- `apps/`: Contains entrypoints for each app (e.g., `apps/web`, `apps/api`).
- `packages/`: Shared libraries and utilities.
- `packages/core/`: Core logic and shared types.

## Framework Quirks
- Generated code: Use `npm run codegen` before committing.
- Migrations: Run `npm run migrate` before `build`.

## Testing Conventions
- Fixtures: Stored in `__fixtures__` directory.
- Integration tests require `npm run start:services` to spin up dependencies.
- Snapshots: Use `npm test:snapshot` to update them.

## Environment Setup
- Required env vars: `API_KEY`, `ENV` (set to `production` for builds).
- Dev server uses `.env.local` for overrides.

## Important Constraints
- Do not commit generated code (`.ts` files in `generated/`).
- CI requires `lint`, `typecheck`, and `test` to pass before merging.