-- Month-over-month % changes; skip gaps where rows aren't 1 month apart
CREATE OR REPLACE TABLE coffee_changes AS
WITH lagged AS (
  SELECT
    month,
    bean_usd_lb,
    retail_usd_lb,
    LAG(month) OVER (ORDER BY month) AS prev_month,
    LAG(bean_usd_lb) OVER (ORDER BY month) AS prev_bean_usd,
    LAG(retail_usd_lb) OVER (ORDER BY month) AS prev_retail_usd
  FROM coffee_monthly
)
SELECT
  month,
  bean_usd_lb,
  retail_usd_lb,
  CASE
    WHEN DATE_DIFF('month', prev_month, month) = 1
    THEN (bean_usd_lb - prev_bean_usd) / prev_bean_usd
  END AS bean_pct,
  CASE
    WHEN DATE_DIFF('month', prev_month, month) = 1
    THEN (retail_usd_lb - prev_retail_usd) / prev_retail_usd
  END AS retail_pct
FROM lagged
ORDER BY month;
