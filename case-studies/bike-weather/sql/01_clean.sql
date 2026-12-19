-- Load Fremont Bridge counts as text so comma-formatted counts (e.g. "1,071") do not fail
CREATE OR REPLACE TABLE raw_bikes AS
SELECT * FROM read_csv_auto('../../../data-raw/fremont_bridge.csv', all_varchar=true);

CREATE OR REPLACE TABLE raw_weather AS
SELECT * FROM read_csv_auto('../../../data-raw/seatac_weather.csv');

-- Roll hourly counts up to daily; keep >= 23 hrs to drop partial 2012-10-02 without losing DST days
CREATE OR REPLACE TABLE bikes_daily AS
SELECT
  strptime("Date", '%m/%d/%Y %I:%M:%S %p')::DATE AS day,
  SUM(TRY_CAST(REPLACE("Fremont Bridge Sidewalks, south of N 34th St Total", ',', '') AS BIGINT)) AS bikes_total,
  SUM(TRY_CAST(REPLACE("Fremont Bridge Sidewalks, south of N 34th St Cyclist West Sidewalk", ',', '') AS BIGINT)) AS bikes_west,
  SUM(TRY_CAST(REPLACE("Fremont Bridge Sidewalks, south of N 34th St Cyclist East Sidewalk", ',', '') AS BIGINT)) AS bikes_east,
  COUNT(*) AS n_hours
FROM raw_bikes
WHERE "Date" IS NOT NULL
GROUP BY day
HAVING COUNT(*) >= 23;

-- TAVG is empty in the NOAA export, so use midpoint of TMAX and TMIN
CREATE OR REPLACE TABLE weather_daily AS
SELECT
  CAST(DATE AS DATE) AS day,
  TRY_CAST(PRCP AS DOUBLE) AS prcp_in,
  TRY_CAST(TMAX AS DOUBLE) AS tmax_f,
  TRY_CAST(TMIN AS DOUBLE) AS tmin_f,
  (TRY_CAST(TMAX AS DOUBLE) + TRY_CAST(TMIN AS DOUBLE)) / 2.0 AS tavg_f,
  TRY_CAST(SNOW AS DOUBLE) AS snow_in,
  TRY_CAST(AWND AS DOUBLE) AS wind_mph
FROM raw_weather
WHERE TRY_CAST(PRCP AS DOUBLE) IS NOT NULL
  AND TRY_CAST(TMAX AS DOUBLE) IS NOT NULL;

CREATE OR REPLACE TABLE bike_weather_daily AS
SELECT
  b.day,
  DAYNAME(b.day) AS day_of_week,
  CASE WHEN DAYOFWEEK(b.day) IN (0, 6) THEN 'weekend' ELSE 'weekday' END AS day_type,
  b.bikes_total,
  b.bikes_west,
  b.bikes_east,
  b.n_hours,
  w.prcp_in,
  w.tmax_f,
  w.tmin_f,
  w.tavg_f,
  w.snow_in,
  w.wind_mph
FROM bikes_daily b
INNER JOIN weather_daily w
  ON b.day = w.day
ORDER BY b.day;

-- Summary check
SELECT
  COUNT(*) AS n_days,
  MIN(day) AS first_day,
  MAX(day) AS last_day,
  MIN(bikes_total) AS min_bikes,
  MAX(bikes_total) AS max_bikes,
  MIN(prcp_in) AS min_prcp,
  MAX(prcp_in) AS max_prcp,
  MIN(tmax_f) AS min_tmax,
  MAX(tmax_f) AS max_tmax
FROM bike_weather_daily;
