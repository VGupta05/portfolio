-- Load FRED CSVs (PCOFFOTMUSDM = cents/lb, APU0000717311 = USD/lb)
CREATE OR REPLACE TABLE raw_bean AS
SELECT * FROM read_csv_auto('../../../data-raw/arabica.csv');

CREATE OR REPLACE TABLE raw_retail AS
SELECT * FROM read_csv_auto('../../../data-raw/retail_coffee.csv');

CREATE OR REPLACE TABLE bean AS
SELECT
  CAST(observation_date AS DATE) AS month,
  TRY_CAST(PCOFFOTMUSDM AS DOUBLE) AS bean_cents_lb
FROM raw_bean
WHERE TRY_CAST(PCOFFOTMUSDM AS DOUBLE) IS NOT NULL;

CREATE OR REPLACE TABLE retail AS
SELECT
  CAST(observation_date AS DATE) AS month,
  TRY_CAST(APU0000717311 AS DOUBLE) AS retail_usd_lb
FROM raw_retail
WHERE TRY_CAST(APU0000717311 AS DOUBLE) IS NOT NULL;

-- Inner join so we only keep overlapping months; convert beans to USD/lb
CREATE OR REPLACE TABLE coffee_monthly AS
SELECT
  b.month,
  b.bean_cents_lb,
  b.bean_cents_lb / 100.0 AS bean_usd_lb,
  r.retail_usd_lb
FROM bean b
INNER JOIN retail r ON b.month = r.month
ORDER BY b.month;

-- Summary check (keep unrounded values inside coffee_monthly)
SELECT
  COUNT(*) AS row_count,
  MIN(month) AS first_month,
  MAX(month) AS last_month,
  ROUND(MIN(bean_usd_lb), 2) AS min_bean_usd,
  ROUND(MAX(bean_usd_lb), 2) AS max_bean_usd,
  ROUND(MIN(retail_usd_lb), 2) AS min_retail_usd,
  ROUND(MAX(retail_usd_lb), 2) AS max_retail_usd
FROM coffee_monthly;

-- Flag gaps in the monthly series
SELECT
  prev_month,
  month,
  DATE_DIFF('month', prev_month, month) AS months_apart
FROM (
  SELECT
    month,
    LAG(month) OVER (ORDER BY month) AS prev_month
  FROM coffee_monthly
)
WHERE months_apart > 1
ORDER BY month;
