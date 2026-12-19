-- Inspect 0-bike days (Nov 13-17, 2026 sensor outage)
SELECT day, day_of_week, bikes_total, prcp_in, tmax_f, snow_in
FROM bike_weather_daily
WHERE bikes_total = 0
ORDER BY day;

-- Rain intensity x weekday vs. weekend (exclude 0-bike outage days)
SELECT
  day_type,
  CASE
    WHEN prcp_in = 0 THEN '1_dry'
    WHEN prcp_in < 0.25 THEN '2_light_rain'
    WHEN prcp_in < 0.50 THEN '3_mod_rain'
    ELSE '4_heavy_rain'
  END AS rain_bucket,
  COUNT(*) AS n_days,
  ROUND(AVG(bikes_total), 0) AS avg_bikes
FROM bike_weather_daily
WHERE bikes_total > 0
GROUP BY day_type, rain_bucket
ORDER BY day_type, rain_bucket;

-- Daily crossings by high-temp bucket, dry vs. rainy
SELECT
  CASE
    WHEN tmax_f < 40 THEN '1_under_40'
    WHEN tmax_f < 55 THEN '2_40_to_54'
    WHEN tmax_f < 70 THEN '3_55_to_69'
    WHEN tmax_f < 85 THEN '4_70_to_84'
    ELSE '5_85_plus'
  END AS temp_bucket,
  COUNT(*) AS n_days,
  ROUND(AVG(CASE WHEN prcp_in = 0 THEN bikes_total END), 0) AS avg_bikes_dry,
  ROUND(AVG(CASE WHEN prcp_in > 0 THEN bikes_total END), 0) AS avg_bikes_rain
FROM bike_weather_daily
WHERE bikes_total > 0
GROUP BY temp_bucket
ORDER BY temp_bucket;

-- Yearly average daily crossings
SELECT
  EXTRACT(YEAR FROM day) AS yr,
  COUNT(*) AS n_days,
  ROUND(AVG(bikes_total), 0) AS avg_bikes,
  ROUND(AVG(prcp_in), 3) AS avg_prcp_in
FROM bike_weather_daily
WHERE bikes_total > 0
GROUP BY yr
ORDER BY yr;
