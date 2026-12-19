-- Correlation between bean % change k months ago and retail % change now
-- Self-join on calendar-month diff so gaps never shift the lag
CREATE OR REPLACE TABLE lag_results AS
SELECT
  t.k AS lag_months,
  ROUND(CORR(r.retail_pct, b.bean_pct), 3) AS corr,
  COUNT(*) AS n_months
FROM range(0, 13) AS t(k)
JOIN coffee_changes r
  ON r.retail_pct IS NOT NULL
JOIN coffee_changes b
  ON b.bean_pct IS NOT NULL
  AND DATE_DIFF('month', b.month, r.month) = t.k
GROUP BY t.k
ORDER BY t.k;

SELECT * FROM lag_results;
