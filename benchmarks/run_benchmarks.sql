-- WTF LivePulse — Benchmark Queries
-- Run EACH query inside Docker with:
--   docker exec -it wtf-livepulse-db-1 psql -U wtf -d wtf_livepulse
-- Then screenshot each EXPLAIN ANALYZE output and save as Q1–Q6.png

-- ============================================================
-- STEP 1: Get a real gym UUID to use in queries
-- ============================================================
SELECT id, name FROM gyms ORDER BY created_at;

-- Copy a UUID from above, then replace <GYM_UUID> below.


-- ============================================================
-- Q1: Live Occupancy — Target <0.5ms
-- Expected index: idx_checkins_live_occupancy (Partial B-Tree)
-- ============================================================
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT COUNT(*) FROM checkins
WHERE gym_id = '<GYM_UUID>'
AND checked_out IS NULL;


-- ============================================================
-- Q2: Today's Revenue — Target <0.8ms
-- Expected index: idx_payments_gym_date (Composite B-Tree)
-- ============================================================
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT COALESCE(SUM(amount), 0) as total
FROM payments
WHERE gym_id = '<GYM_UUID>'
AND paid_at >= CURRENT_DATE;


-- ============================================================
-- Q3: Churn Risk Members — Target <1ms
-- Expected index: idx_members_churn_risk (Partial B-Tree, status='active')
-- ============================================================
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT id, name, last_checkin_at,
  CASE
    WHEN last_checkin_at < NOW() - INTERVAL '60 days' THEN 'CRITICAL'
    WHEN last_checkin_at < NOW() - INTERVAL '45 days' THEN 'HIGH'
    ELSE 'HEALTHY'
  END as risk_level
FROM members
WHERE status = 'active'
AND last_checkin_at < NOW() - INTERVAL '45 days'
ORDER BY last_checkin_at ASC;


-- ============================================================
-- Q4: Peak Hour Heatmap from Materialized View — Target <0.3ms
-- Expected index: idx_gym_hourly_stats_unique (Unique B-Tree)
-- ============================================================
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT * FROM gym_hourly_stats
WHERE gym_id = '<GYM_UUID>'
ORDER BY day_of_week, hour_of_day;


-- ============================================================
-- Q5: Cross-Gym Revenue Comparison — Target <2ms
-- Expected index: idx_payments_date (B-Tree on paid_at DESC)
-- ============================================================
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT g.id as gym_id, g.name as gym_name,
       COALESCE(SUM(p.amount), 0) as total_revenue
FROM gyms g
LEFT JOIN payments p ON g.id = p.gym_id
AND p.paid_at >= NOW() - INTERVAL '30 days'
GROUP BY g.id, g.name
ORDER BY total_revenue DESC;


-- ============================================================
-- Q6: Active Anomalies — Target <0.3ms
-- Expected index: idx_anomalies_active (Partial B-Tree, resolved=FALSE)
-- ============================================================
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT a.*, g.name as gym_name
FROM anomalies a
JOIN gyms g ON a.gym_id = g.id
WHERE a.resolved = FALSE
ORDER BY a.detected_at DESC;
