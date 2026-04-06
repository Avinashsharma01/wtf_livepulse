# Benchmark Screenshots

Place EXPLAIN ANALYZE screenshots here after running the system.

## How to generate screenshots:

```bash
# Connect to the database:
docker exec -it wtf-livepulse-db-1 psql -U wtf -d wtf_livepulse

# Get a gym UUID:
SELECT id, name FROM gyms LIMIT 1;

# Run each query:
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) SELECT COUNT(*) FROM checkins WHERE gym_id = '<uuid>' AND checked_out IS NULL;
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) SELECT COALESCE(SUM(amount), 0) FROM payments WHERE gym_id = '<uuid>' AND paid_at >= CURRENT_DATE;
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) SELECT id, name, last_checkin_at FROM members WHERE status = 'active' AND last_checkin_at < NOW() - INTERVAL '45 days';
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) SELECT * FROM gym_hourly_stats WHERE gym_id = '<uuid>';
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) SELECT gym_id, SUM(amount) FROM payments WHERE paid_at >= NOW() - INTERVAL '30 days' GROUP BY gym_id ORDER BY SUM(amount) DESC;
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) SELECT * FROM anomalies WHERE resolved = FALSE ORDER BY detected_at DESC;
```

Screenshot each result and save as Q1_live_occupancy.png through Q6_active_anomalies.png
