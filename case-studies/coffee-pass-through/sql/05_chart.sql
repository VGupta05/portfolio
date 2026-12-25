-- Export monthly USD/lb and indexed prices (1992-01 = 100) for the site chart
COPY (
  SELECT
    strftime(month, '%Y-%m') AS period,
    ROUND(bean_usd_lb, 2) AS bean_usd_lb,
    ROUND(retail_usd_lb, 2) AS retail_usd_lb,
    ROUND(bean_usd_lb / FIRST_VALUE(bean_usd_lb) OVER (ORDER BY month) * 100, 1) AS bean_index,
    ROUND(retail_usd_lb / FIRST_VALUE(retail_usd_lb) OVER (ORDER BY month) * 100, 1) AS retail_index
  FROM coffee_monthly
  ORDER BY month
) TO 'data/coffee_chart.csv' (HEADER);

-- Same export with every bean month kept, for drawing the chart.
-- Store prices stay blank in the 41 months BLS did not report.
COPY (
  SELECT
    strftime(b.month, '%Y-%m') AS period,
    ROUND(b.bean_cents_lb / 100.0, 2) AS bean_usd_lb,
    ROUND(r.retail_usd_lb, 2) AS retail_usd_lb,
    ROUND(b.bean_cents_lb / FIRST_VALUE(b.bean_cents_lb) OVER (ORDER BY b.month) * 100, 1) AS bean_index,
    ROUND(r.retail_usd_lb / FIRST_VALUE(r.retail_usd_lb) OVER (ORDER BY b.month) * 100, 1) AS retail_index
  FROM bean b
  LEFT JOIN retail r ON b.month = r.month
  WHERE b.month BETWEEN DATE '1992-01-01' AND DATE '2026-11-01'
  ORDER BY b.month
) TO 'data/coffee_chart_full.csv' (HEADER);
