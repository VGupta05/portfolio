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
