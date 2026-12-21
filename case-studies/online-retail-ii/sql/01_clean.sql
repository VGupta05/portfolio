-- CS-05: Online Retail II (UCI, 2009-2011)
-- Clean and stage ~1.06M UK e-commerce transactions in DuckDB.

-- 1. Load raw CSV (combined from both Excel sheets)
CREATE OR REPLACE TABLE raw_retail AS
SELECT *
FROM read_csv_auto('../data-raw/online-retail-ii/online_retail_ii.csv', all_varchar = true);

-- 2. Deduplicate the Dec 1-9, 2010 sheet overlap and cast columns cleanly.
CREATE OR REPLACE TABLE retail_clean AS
WITH typed AS (
  SELECT
    TRIM(Invoice)                                               AS invoice,
    UPPER(TRIM(StockCode))                                      AS stock_code,
    TRIM(Description)                                           AS description,
    TRY_CAST(Quantity AS INTEGER)                               AS quantity,
    TRY_CAST(InvoiceDate AS TIMESTAMP)                          AS invoice_ts,
    TRY_CAST(Price AS DOUBLE)                                   AS unit_price,
    -- Customer ID comes in as '13085.0' or blank; strip trailing '.0' and turn blanks into NULL
    NULLIF(REPLACE(TRIM("Customer ID"), '.0', ''), '')          AS customer_id,
    TRIM(Country)                                               AS country,
    source_sheet
  FROM raw_retail
)
SELECT
  invoice,
  stock_code,
  description,
  quantity,
  invoice_ts,
  DATE_TRUNC('month', invoice_ts)::DATE                         AS order_month,
  unit_price,
  ROUND(quantity * unit_price, 2)                               AS line_revenue,
  customer_id,
  country,
  -- Flag 1: TRUE if invoice starts with 'C' (cancellation)
  (invoice LIKE 'C%')                                          AS is_cancel,
  -- Flag 2: TRUE if invoice starts with 'A' (bad-debt adjustment)
  (invoice LIKE 'A%')                                           AS is_bad_debt,
  -- Flag 3: TRUE if stock_code is a non-product fee/shipping/adjustment code
  (stock_code IN (
    'POST', 'DOT', 'M', 'D', 'B', 'C2', 'S', 'CRUK',
    'AMAZONFEE', 'BANK CHARGES', 'ADJUST', 'ADJUST2',
    'TEST001', 'TEST002', 'PADS'
  ))                                                            AS is_non_product
FROM typed
WHERE invoice_ts IS NOT NULL
  -- Drop the Dec 1-9, 2010 overlap from the first sheet so those 9 days aren't double-counted
  AND NOT (source_sheet = 'Year 2009-2010' AND invoice_ts >= TIMESTAMP '2010-12-01');

-- 3. Build a clean product-only sales & cancellations view (excludes bad debt, non-product fees, and zero/negative prices)
CREATE OR REPLACE TABLE product_lines AS
SELECT *
FROM retail_clean
WHERE NOT is_bad_debt
  AND NOT is_non_product
  AND unit_price > 0
  AND quantity != 0;

-- 4. Quick sanity check: how many rows did we start with, how many after dedup, and how many clean product lines?
SELECT 'raw_retail'    AS tbl, COUNT(*) AS rows FROM raw_retail
UNION ALL
SELECT 'retail_clean'  AS tbl, COUNT(*) AS rows FROM retail_clean
UNION ALL
SELECT 'product_lines' AS tbl, COUNT(*) AS rows FROM product_lines;

-- 5. Verify date range and cancellation split in product_lines
SELECT
  is_cancel,
  COUNT(*)                       AS line_items,
  COUNT(DISTINCT invoice)        AS invoices,
  ROUND(SUM(line_revenue), 2)    AS total_gbp
FROM product_lines
GROUP BY is_cancel
ORDER BY is_cancel;
