-- CS-05: Online Retail II (UCI, 2009-2011)
-- Export clean summary CSVs for Python modeling, Power BI, and the web chart.

-- 1. Monthly new vs. returning buyer net revenue (24 full months: 2009-12 to 2011-11)
COPY (
  WITH first_buy AS (
    SELECT customer_id, MIN(order_month) AS first_month
    FROM product_lines
    WHERE customer_id IS NOT NULL AND NOT is_cancel
    GROUP BY customer_id
  )
  SELECT
    STRFTIME(p.order_month, '%Y-%m')                                                              AS month,
    ROUND(SUM(CASE WHEN NOT p.is_cancel THEN p.line_revenue ELSE 0 END), 2)                       AS gross_gbp,
    ROUND(ABS(SUM(CASE WHEN p.is_cancel THEN p.line_revenue ELSE 0 END)), 2)                      AS cancel_gbp,
    ROUND(SUM(p.line_revenue), 2)                                                                 AS net_gbp,
    ROUND(SUM(CASE WHEN p.order_month = f.first_month THEN p.line_revenue ELSE 0 END), 2)         AS new_buyer_gbp,
    ROUND(SUM(CASE WHEN p.order_month > f.first_month THEN p.line_revenue ELSE 0 END), 2)         AS returning_buyer_gbp,
    ROUND(
      100.0 * SUM(CASE WHEN p.order_month > f.first_month THEN p.line_revenue ELSE 0 END)
      / NULLIF(SUM(p.line_revenue), 0),
      1
    )                                                                                             AS returning_rev_pct,
    COUNT(DISTINCT p.customer_id)                                                                 AS active_customers
  FROM product_lines p
  JOIN first_buy f ON p.customer_id = f.customer_id
  WHERE p.order_month < DATE '2011-12-01'
  GROUP BY p.order_month
  ORDER BY p.order_month
) TO 'case-studies/online-retail-ii/data/monthly_revenue.csv' (HEADER, DELIMITER ',');

-- 2. Customer-level summary table (for Power BI + Python Pareto/RFM/significance checks)
COPY (
  SELECT
    customer_id,
    ANY_VALUE(country)                                                AS country,
    MIN(CASE WHEN NOT is_cancel THEN order_month END)                 AS first_month,
    MAX(CASE WHEN NOT is_cancel THEN order_month END)                 AS last_month,
    COUNT(DISTINCT CASE WHEN NOT is_cancel THEN invoice END)          AS purchase_orders,
    COUNT(DISTINCT CASE WHEN is_cancel THEN invoice END)              AS cancel_orders,
    ROUND(SUM(CASE WHEN NOT is_cancel THEN line_revenue ELSE 0 END), 2) AS gross_gbp,
    ROUND(ABS(SUM(CASE WHEN is_cancel THEN line_revenue ELSE 0 END)), 2) AS cancel_gbp,
    ROUND(SUM(line_revenue), 2)                                       AS net_gbp,
    CASE
      WHEN COUNT(DISTINCT CASE WHEN NOT is_cancel THEN invoice END) = 1           THEN 'One-off (1 order)'
      WHEN COUNT(DISTINCT CASE WHEN NOT is_cancel THEN invoice END) BETWEEN 2 AND 4 THEN 'Repeat (2-4 orders)'
      ELSE 'Power (5+ orders)'
    END                                                               AS segment
  FROM product_lines
  WHERE customer_id IS NOT NULL
  GROUP BY customer_id
  HAVING COUNT(DISTINCT CASE WHEN NOT is_cancel THEN invoice END) >= 1
  ORDER BY net_gbp DESC
) TO 'case-studies/online-retail-ii/data/customers.csv' (HEADER, DELIMITER ',');

-- 3. Quarterly cohort retention matrix (months since first purchase: 0 to 12)
COPY (
  WITH first_buy AS (
    SELECT customer_id, MIN(order_month) AS cohort_month
    FROM product_lines
    WHERE customer_id IS NOT NULL AND NOT is_cancel
    GROUP BY customer_id
  ),
  cohort_size AS (
    SELECT cohort_month, COUNT(DISTINCT customer_id) AS cohort_customers
    FROM first_buy
    GROUP BY cohort_month
  ),
  activity AS (
    SELECT
      f.cohort_month,
      DATE_DIFF('month', f.cohort_month, p.order_month) AS months_since,
      COUNT(DISTINCT p.customer_id)                     AS active_customers
    FROM product_lines p
    JOIN first_buy f ON p.customer_id = f.customer_id
    WHERE NOT p.is_cancel
      AND p.order_month < DATE '2011-12-01'
    GROUP BY 1, 2
  )
  SELECT
    STRFTIME(a.cohort_month, '%Y-%m') AS cohort_month,
    a.months_since,
    c.cohort_customers,
    a.active_customers,
    ROUND(100.0 * a.active_customers / c.cohort_customers, 1) AS retention_pct
  FROM activity a
  JOIN cohort_size c ON a.cohort_month = c.cohort_month
  WHERE a.months_since BETWEEN 0 AND 12
  ORDER BY a.cohort_month, a.months_since
) TO 'case-studies/online-retail-ii/data/cohort_retention.csv' (HEADER, DELIMITER ',');
