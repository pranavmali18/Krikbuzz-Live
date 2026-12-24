# Krikbuzz Live
Node 22.13+ required. From the project root, run `cd backend`, then `npm install`, copy `.env.example` to `.env`, replace credentials and add a Gemini API key, then `npm start`. Open http://localhost:8080. Use a continuously running Node host with WebSocket support and configure MONGODB_URI for a persistent MongoDB server. Do not deploy this server as a Vercel serverless function. Never commit .env. Run `npm test` for the smoke test (server must be running).

The demo generates a delivery every three seconds. Over indices are zero-based in the API. Chat fails closed when AI is unavailable. Commentary has a deterministic fallback. Ask uses verified deterministic aggregates; the LLM classification is advisory only. This is a prototype: simplified batter rotation, no Redis, no PWA, no push, no load-test certification. Review and extend before submission; do not claim independent authorship of generated code.

## Project layout
`frontend/` contains HTML, CSS and browser JavaScript. `backend/` contains the Node server, cricket logic, dependencies, environment configuration and tests. The backend serves the frontend on the same origin to preserve REST and WebSocket compatibility. Run backend tests from `backend/`. The frontend also has its own npm package for independent development. Build Docker from the project root.

## Verification and deployment
Run `node --test test/cricket.test.js` for dependency-free scoring tests. With the server running, run `node --test test/smoke.test.js` for HTTP smoke tests. Deploy the Dockerfile to a long-running Node host with WebSocket support, a reachable MongoDB server, and a stable JWT secret. Configure Gemini and admin credentials as environment secrets. Do not deploy to a serverless-only static host. The simulator is synthetic, not an official cricket data feed. Over indices in API requests are zero-based. Each completed innings starts a fresh simulated innings with a monotonically increasing sequence.

## Independent frontend development (Windows PowerShell)

Terminal 1, from the project root:

```powershell
cd backend
npm install
# First run only: Copy-Item .env.example .env
npm start
```

Configure `.env` before starting. Terminal 2, from the project root:

```powershell
cd frontend
npm install
npm run dev
```

Vite opens http://localhost:5173 in the default browser. Use `npm run dev:edge` instead on Windows to open Microsoft Edge explicitly. REST and WebSocket traffic are proxied to port 8080. Keep both terminals running. `npm run build` creates `frontend/dist`; `npm run preview` previews it locally with the same backend proxy. The existing production Docker deployment continues to serve the original static frontend from Express on port 8080.

## MongoDB
Start your local MongoDB service before starting the backend. Set `MONGODB_URI=mongodb://127.0.0.1:27017` and `MONGODB_DB=krikbuzz_live` in backend/.env. Collections and indexes are created automatically. Existing SQLite records are not migrated. For deployment use a reachable MongoDB instance such as Atlas. Run only one backend instance.

## Gemini setup and diagnostics
Create a key at https://aistudio.google.com/apikey. Copy backend/.env.example to backend/.env, set GEMINI_API_KEY and a stable random JWT_SECRET. GEMINI_MODEL defaults to gemini-3.5-flash-lite; choose a generateContent-capable model available to your account if necessary. Stop the simulator before running `npm run check:ai` to test the provider independently. `npm run test:unit` runs offline tests. Commentary is AI-selected from factual alternatives, marked [AI] when successful; fallback is not marked AI. HTTP 429 triggers a shared cooldown, so live scoring continues without claiming AI output. A continuous three-second feed requires sufficient provider quota; free tiers may not support it. Chat fails closed during outages. No live provider or MongoDB integration test was performed in the packaging environment.

## Additional features (v2)
Run `npm install` again in backend and frontend. Keep your existing `.env` private. Start backend with `npm start`, frontend with `npm run dev:edge`. Existing MongoDB collections are retained; two new collections store summaries and push subscriptions.

- Innings summary: after an innings ends, three factual highlights are saved and broadcast. Gemini selects their order; a deterministic fallback is labeled if AI is unavailable. Existing completed innings are not backfilled.
- Voice: use Voice question in a browser supporting SpeechRecognition (permission and browser service required).
- Offline: visit the application online first, then reload once so the service worker caches the app resources. Offline shows the last saved score; live actions require network. Use localhost or HTTPS. Test with DevTools offline mode.
- Push: run `npx web-push generate-vapid-keys` in backend; add VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT (mailto:your-email@example.com) to backend `.env`, restart, sign in and enable wicket notifications. Requires HTTPS or localhost, permission and supported push service. Never commit private keys.
- Redis: optional; set REDIS_URL=redis://127.0.0.1:6379 on both backend instances, use the same MongoDB and explicit JWT_SECRET. Run exactly one simulator (`SIMULATOR_ENABLED=true`), set `SIMULATOR_ENABLED=false` and PORT=8081 on the second instance. Connect clients to each instance and compare sequence delivery. Admin simulation is disabled on the secondary. Redis distributes live events; prediction locking and chat rate limits are still per process, so route writes to the primary for multi-instance deployment. This is not a high-availability simulator election system.
- Load test: `npm run test:load` from backend with server running. Optional TEST_URL points at deployed origin. Reports fan-out spread, not end-to-end latency. A delivery crossing the measurement window boundary can cause an incomplete count; rerun if necessary.
- Unit tests: `node --test test/cricket.test.js test/ai.test.js test/extras.test.js`. Live integration, browser, Redis, push and deployment checks must be repeated on your machine.
