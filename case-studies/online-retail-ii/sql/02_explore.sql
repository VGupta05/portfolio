-- CS-03: Online Retail II (UCI, 2009-2011)
-- Core retail and merchandising exploration queries.

-- Q1: How big is the cancellation drag on gross product sales?
SELECT
  ROUND(SUM(CASE WHEN NOT is_cancel THEN line_revenue ELSE 0 END), 2) AS gross_sales_gbp,
  ROUND(SUM(CASE WHEN is_cancel     THEN line_revenue ELSE 0 END), 2) AS cancellations_gbp,
  ROUND(SUM(line_revenue), 2)                                         AS net_sales_gbp,
  ROUND(
    100.0 * ABS(SUM(CASE WHEN is_cancel THEN line_revenue ELSE 0 END))
    / NULLIF(SUM(CASE WHEN NOT is_cancel THEN line_revenue ELSE 0 END), 0),
    2
  )                                                                   AS cancel_pct_of_gross
FROM product_lines;

-- Q2: How much net product revenue comes from identified customers vs. guest (NULL customer_id) checkouts?
SELECT
  CASE WHEN customer_id IS NULL THEN 'Guest (No ID)' ELSE 'Identified Customer' END AS buyer_type,
  COUNT(DISTINCT invoice)                                                          AS invoices,
  ROUND(SUM(line_revenue), 2)                                                      AS net_gbp,
  ROUND(100.0 * SUM(line_revenue) / SUM(SUM(line_revenue)) OVER (), 1)             AS pct_of_net
FROM product_lines
GROUP BY 1
ORDER BY net_gbp DESC;

-- Q3: HEADLINE QUESTION — Repeat buyers vs. One-off buyers (identified customers only).
--     Count distinct non-cancelled purchase invoices per customer, then classify:
--     1 order = 'One-off (1 order)', 2-4 orders = 'Repeat (2-4 orders)', 5+ orders = 'Power (5+ orders)'
WITH cust_stats AS (
  SELECT
    customer_id,
    COUNT(DISTINCT CASE WHEN NOT is_cancel THEN invoice END) AS purchase_orders,
    COUNT(DISTINCT CASE WHEN is_cancel THEN invoice END)     AS cancel_orders,
    SUM(CASE WHEN NOT is_cancel THEN line_revenue ELSE 0 END) AS gross_gbp,
    SUM(line_revenue)                                         AS net_gbp,
    MIN(CASE WHEN NOT is_cancel THEN order_month END)         AS first_month
  FROM product_lines
  WHERE customer_id IS NOT NULL
  GROUP BY customer_id
  HAVING COUNT(DISTINCT CASE WHEN NOT is_cancel THEN invoice END) >= 1
),
segmented AS (
  SELECT
    *,
    CASE
      WHEN purchase_orders = 1           THEN 'One-off (1 order)'
      WHEN purchase_orders BETWEEN 2 AND 4 THEN 'Repeat (2-4 orders)'
      ELSE 'Power (5+ orders)'
    END AS segment
  FROM cust_stats
)
SELECT
  segment,
  COUNT(*)                                                                AS customers,
  ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1)                      AS pct_customers,
  ROUND(SUM(net_gbp), 2)                                                  AS net_gbp,
  ROUND(100.0 * SUM(net_gbp) / SUM(SUM(net_gbp)) OVER (), 1)              AS pct_net_rev,
  ROUND(SUM(net_gbp) / NULLIF(SUM(purchase_orders), 0), 2)                AS avg_order_val_gbp
FROM segmented
GROUP BY segment
ORDER BY net_gbp DESC;

-- Q4: Pareto / Concentration — what share of net revenue comes from the top 1%, 5%, and 10% of customers?
WITH cust_rev AS (
  SELECT
    customer_id,
    SUM(line_revenue) AS net_gbp
  FROM product_lines
  WHERE customer_id IS NOT NULL
  GROUP BY customer_id
  HAVING SUM(line_revenue) > 0
),
ranked AS (
  SELECT
    customer_id,
    net_gbp,
    PERCENT_RANK() OVER (ORDER BY net_gbp DESC) AS pct_rank
  FROM cust_rev
)
SELECT
  ROUND(100.0 * SUM(CASE WHEN pct_rank <= 0.01 THEN net_gbp ELSE 0 END) / SUM(net_gbp), 1) AS top_1pct_share,
  ROUND(100.0 * SUM(CASE WHEN pct_rank <= 0.05 THEN net_gbp ELSE 0 END) / SUM(net_gbp), 1) AS top_5pct_share,
  ROUND(100.0 * SUM(CASE WHEN pct_rank <= 0.10 THEN net_gbp ELSE 0 END) / SUM(net_gbp), 1) AS top_10pct_share,
  COUNT(*)                                                                                  AS positive_customers
FROM ranked;

-- Q5: Monthly net revenue and repeat-buyer share over the 24 full months (Dec 2009 to Nov 2011; Dec 2011 is partial through Dec 9).
--     Hint: a customer is a "returning buyer" in order_month if order_month > their first_month.
WITH first_buy AS (
  SELECT
    customer_id,
    MIN(order_month) AS first_month
  FROM product_lines
  WHERE customer_id IS NOT NULL AND NOT is_cancel
  GROUP BY customer_id
)
SELECT
  p.order_month,
  ROUND(SUM(p.line_revenue), 2)                                                                        AS net_gbp,
  ROUND(SUM(CASE WHEN p.order_month = f.first_month THEN p.line_revenue ELSE 0 END), 2)                AS new_buyer_gbp,
  ROUND(SUM(CASE WHEN p.order_month > f.first_month THEN p.line_revenue ELSE 0 END), 2)                AS returning_buyer_gbp,
  ROUND(
    100.0 * SUM(CASE WHEN p.order_month > f.first_month THEN p.line_revenue ELSE 0 END)
    / NULLIF(SUM(p.line_revenue), 0),
    1
  )                                                                                                    AS returning_rev_pct
FROM product_lines p
JOIN first_buy f ON p.customer_id = f.customer_id
WHERE p.order_month < DATE '2011-12-01'
GROUP BY p.order_month
ORDER BY p.order_month;
