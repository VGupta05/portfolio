-- Export clean daily dataset for Python forecast model and site charts
COPY (
  SELECT
    strftime(day, '%Y-%m-%d') AS day,
    EXTRACT(YEAR FROM day)::INT AS year,
    EXTRACT(MONTH FROM day)::INT AS month,
    DAYOFWEEK(day)::INT AS dow,
    day_type,
    bikes_total,
    bikes_west,
    bikes_east,
    ROUND(prcp_in, 2) AS prcp_in,
    ROUND(tmax_f, 1) AS tmax_f,
    ROUND(tmin_f, 1) AS tmin_f,
    ROUND(snow_in, 2) AS snow_in,
    ROUND(wind_mph, 2) AS wind_mph
  FROM bike_weather_daily
  WHERE bikes_total > 0
  ORDER BY day
) TO 'data/bike_weather_daily.csv' (HEADER);

SELECT COUNT(*) AS exported_days
FROM bike_weather_daily
WHERE bikes_total > 0;
