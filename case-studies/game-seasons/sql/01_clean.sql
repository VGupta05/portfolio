-- Clean 5-minute Steam player counts for GTA V, CS:GO, and Rocket League.
-- Raw files live outside the repo in ../../../data-raw/PlayerCountHistoryPart1/.

CREATE OR REPLACE TABLE raw_players AS
SELECT 'gta_v' AS game, 'GTA V' AS label, Time AS ts, Playercount AS players
FROM read_csv_auto('../../../data-raw/PlayerCountHistoryPart1/271590.csv')
UNION ALL
SELECT 'csgo' AS game, 'CS:GO' AS label, Time AS ts, Playercount AS players
FROM read_csv_auto('../../../data-raw/PlayerCountHistoryPart1/730.csv')
UNION ALL
SELECT 'rocket_league' AS game, 'Rocket League' AS label, Time AS ts, Playercount AS players
FROM read_csv_auto('../../../data-raw/PlayerCountHistoryPart1/252950.csv');

-- Roll 5-minute readings to daily avg/peak and drop collector outage days (<200 of 288 readings)
CREATE OR REPLACE TABLE games_daily AS
SELECT
  game,
  label,
  DATE_TRUNC('day', ts)::DATE AS day,
  COUNT(players) AS obs,
  ROUND(AVG(players))::BIGINT AS avg_players,
  MAX(players)::BIGINT AS peak_players
FROM raw_players
GROUP BY game, label, day
HAVING COUNT(players) >= 200
ORDER BY game, day;

-- Sanity check: 969 valid days per game (4 shared collector-outage days dropped)
SELECT
  game,
  COUNT(*) AS days,
  MIN(day) AS first_day,
  MAX(day) AS last_day,
  ROUND(AVG(avg_players)) AS overall_avg,
  MAX(peak_players) AS peak_5min
FROM games_daily
GROUP BY game
ORDER BY game;
