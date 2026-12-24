# Architecture
Browser → Express REST / WebSocket → MongoDB. A single event-loop writer assigns monotonically increasing sequences and commits before broadcasting. A shared asynchronous queue serializes delivery insertion, prediction locking and replay. New sockets are excluded from broadcasts until replay completes. The browser deduplicates by sequence and reconnects with its last seen sequence. AI commentary is asynchronous and updates stored delivery records separately. Predictions use a unique composite key and idempotent settlement (not a multi-document transaction). Chat rate limits are per user in memory and moderation fails closed. Ask computes numeric answers from stored deliveries rather than trusting model output.

At 100,000 fans, socket memory, outbound bandwidth, database scans and replay payloads become bottlenecks. Use indexed aggregate collections, a durable event log and Redis pub/sub across socket gateways. Use a single elected simulator and sequence allocator; subscribe before replay and buffer/deduplicate live events. Add backpressure and distributed rate limits. The current implementation is single-instance only.

## Directory separation
The frontend is located in `frontend/` and the backend in `backend/`. Express serves the frontend using an absolute path resolved relative to the backend module. Both use one public origin.

For local development, Vite serves the frontend on port 5173 and proxies `/api` and `/ws` to Express on port 8080. The production single-origin architecture remains unchanged.
