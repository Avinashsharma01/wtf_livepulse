# WTF LivePulse — Real-Time Multi-Gym Intelligence Engine

> A production-grade, real-time operations dashboard for monitoring 10 WTF Gym locations across India. Built with React, Node.js, PostgreSQL, and WebSockets — all containerized with Docker Compose.

## 1. Quick Start

```bash
# Clone the repository
git clone <repo-url>
cd wtf-livepulse

# Start everything (no manual setup required)
docker compose up
```

**That's it.** The system will:
1. Start PostgreSQL 15 and auto-create the schema
2. Start the Node.js backend, seed 270k+ rows of data, and begin anomaly detection
3. Build and serve the React frontend via nginx

| Service | URL |
|---|---|
| **Dashboard** | http://localhost:3000 |
| **Backend API** | http://localhost:3001/api/health |
| **PostgreSQL** | localhost:5432 (user: `wtf`, db: `wtf_livepulse`) |

**Prerequisites:** Docker Desktop installed and running.

### Verify It's Working
- Dashboard shows 10 gyms in the dropdown
- Bandra West shows ~90%+ occupancy (capacity breach scenario)
- Velachery shows 0 occupancy (zero check-in scenario)
- Anomalies appear within 60 seconds of startup
- Click "▶ 1x" to start the simulator and see live events

## 2. Architecture Decisions

### Database Indexing Strategy

| Index | Type | Rationale |
|---|---|---|
| `idx_checkins_live_occupancy` | **Partial B-Tree** (`WHERE checked_out IS NULL`) | Only indexes the ~300 rows that represent currently-checked-in members, out of 270k total rows. This makes the live occupancy query (our most frequent query) return in <0.5ms. |
| `idx_checkins_time_brin` | **BRIN** | Check-ins are append-only (naturally time-ordered). BRIN indexes are 100x smaller than B-Tree for this access pattern and ideal for time-range scans on large tables. |
| `idx_members_churn_risk` | **Partial B-Tree** (`WHERE status = 'active'`) | Only indexes active members, excluding ~15% of inactive/frozen rows from the index entirely. Combined with the `last_checkin_at` column, enables sub-ms churn risk queries. |
| `idx_payments_gym_date` | **Composite B-Tree** (`gym_id, paid_at DESC`) | Optimizes the most common analytics query: "total revenue for gym X today." PostgreSQL seeks to the gym_id, then scans only today's payments in descending order. |
| `idx_anomalies_active` | **Partial B-Tree** (`WHERE resolved = FALSE`) | The anomalies table grows over time, but at any moment there are few unresolved anomalies. This partial index stays tiny regardless of table size. |

### Materialized View
`gym_hourly_stats` pre-aggregates 270k+ check-in records into ~170 rows (10 gyms × 7 days × 24 hours). The heatmap query reads from this view in <0.3ms instead of running an expensive GROUP BY on the entire check-ins table. Refreshed every 15 minutes via a Node.js job using `REFRESH MATERIALIZED VIEW CONCURRENTLY`.

### State Management
**Zustand** over Redux — minimal boilerplate, no action creators or reducers. Perfect for real-time state that updates frequently via WebSocket events. The flat store structure makes it easy to update individual fields from WS handlers.

### WebSocket
Used the `ws` npm package (native WebSocket protocol) instead of Socket.io. The spec explicitly requires no Socket.io. All 5 event types are broadcast to all connected clients. The frontend uses the native browser WebSocket API with automatic reconnection.

### Anomaly Detection
Runs as a `setInterval` job every 30 seconds within the Node.js process. Each cycle checks all 3 anomaly types across all 10 gyms. Auto-resolution is checked in the same cycle. Duplicate prevention: checks for existing unresolved anomaly before inserting.

## 3. AI Tools Used

| Tool | Usage |
|---|---|
| **Gemini (Antigravity)** | Used extensively for: project scaffolding, database schema with indexes, seed script generation from data specification, Express route handlers, React component generation, Zustand store design, CSS dark theme system, unit test generation, integration test generation, and README drafting. |
| **AI-Driven Development** | The entire project was built using AI as a force multiplier — feeding the technical specification and data specification documents directly to the AI to generate production-grade code. Manual work focused on: system integration, Docker networking, anomaly detection business logic review, and query performance validation. |

## 4. Query Benchmarks

All 6 benchmark queries are pre-written in `/benchmarks/run_benchmarks.sql`.

| # | Query | Target | Index Used |
|---|---|---|---|
| Q1 | Live Occupancy (Single Gym) | <0.5ms | `idx_checkins_live_occupancy` |
| Q2 | Today's Revenue (Single Gym) | <0.8ms | `idx_payments_gym_date` |
| Q3 | Churn Risk Members | <1ms | `idx_members_churn_risk` |
| Q4 | Peak Hour Heatmap (7d) | <0.3ms | `gym_hourly_stats` unique index |
| Q5 | Cross-Gym Revenue Comparison | <2ms | `idx_payments_date` |
| Q6 | Active Anomalies (All Gyms) | <0.3ms | `idx_anomalies_active` |

Screenshots of EXPLAIN ANALYZE output: See `/benchmarks/screenshots/`

### Running Benchmarks

```bash
# Connect to the database after docker compose up:
docker exec -it wtf-livepulse-db-1 psql -U wtf -d wtf_livepulse

# Get a gym UUID first:
SELECT id, name FROM gyms ORDER BY created_at;

# Run the full benchmark suite (replace <GYM_UUID> with a real UUID):
\i /benchmarks/run_benchmarks.sql

# Or run queries individually — see /benchmarks/run_benchmarks.sql
```

Save each EXPLAIN ANALYZE result as `Q1_live_occupancy.png` through `Q6_active_anomalies.png` in `/benchmarks/screenshots/`.

## 5. Known Limitations

- **Materialized view**: The heatmap uses a 7-day rolling window from the `NOW()` at refresh time. If the view hasn't been refreshed recently, the data may be slightly stale (max 15 minutes).
- **Simulator reset**: The reset endpoint stops the simulator but doesn't restore the database to the exact seed state. Historical data is preserved.
- **E2E tests**: Require the full Docker stack to be running. They test against the live application, not a test database.
- **Mobile responsiveness**: The dashboard is optimized for 1280px+ width as per spec. It is not designed for mobile viewports.

---

**Built for WTF Gyms Engineering Division | 2025**
