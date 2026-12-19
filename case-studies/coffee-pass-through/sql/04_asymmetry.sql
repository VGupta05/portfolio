-- Compare retail moves 2 months after bean hikes vs drops
CREATE OR REPLACE TABLE asymmetry_results AS
SELECT
  CASE
    WHEN b.bean_pct > 0 THEN 'bean_up'
    WHEN b.bean_pct < 0 THEN 'bean_down'
  END AS bean_direction,
  COUNT(*) AS n_months,
  ROUND(AVG(b.bean_pct) * 100, 2) AS avg_bean_pct,
  ROUND(AVG(r.retail_pct) * 100, 2) AS avg_retail_pct
FROM coffee_changes r
JOIN coffee_changes b
  ON DATE_DIFF('month', b.month, r.month) = 2
WHERE r.retail_pct IS NOT NULL
  AND b.bean_pct IS NOT NULL
  AND b.bean_pct <> 0
GROUP BY bean_direction
ORDER BY bean_direction;

SELECT * FROM asymmetry_results;
