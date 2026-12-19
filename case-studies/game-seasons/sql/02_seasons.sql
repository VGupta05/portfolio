-- Measure launch spike and day-30/day-60 lift vs. each event's prior 28-day baseline.
-- Days -29..-2 form the baseline; days 0..6 are launch week.

CREATE OR REPLACE TABLE season_events AS
SELECT * FROM (VALUES
  ('gta_v',         'Southern SA Super Sport Series', DATE '2018-03-20', 'DLC'),
  ('gta_v',         'After Hours',                    DATE '2018-07-24', 'DLC'),
  ('gta_v',         'Arena War',                      DATE '2018-12-11', 'DLC'),
  ('gta_v',         'Diamond Casino & Resort',        DATE '2019-07-23', 'DLC'),
  ('gta_v',         'Diamond Casino Heist',           DATE '2019-12-12', 'DLC'),
  ('csgo',          'Danger Zone + Free-to-Play',     DATE '2018-12-06', 'F2P + Mode'),
  ('csgo',          'Operation Shattered Web',        DATE '2019-11-18', 'Operation'),
  ('rocket_league', 'Rocket Pass 1',                  DATE '2018-09-05', 'Pass'),
  ('rocket_league', 'Rocket Pass 2',                  DATE '2018-12-10', 'Pass'),
  ('rocket_league', 'Rocket Pass 3',                  DATE '2019-04-17', 'Pass'),
  ('rocket_league', 'Rocket Pass 4',                  DATE '2019-08-28', 'Pass'),
  ('rocket_league', 'Rocket Pass 5',                  DATE '2019-12-04', 'Pass'),
  ('rocket_league', 'Rocket Pass 6',                  DATE '2020-03-25', 'Pass')
) AS t(game, event, launch_date, type);

CREATE OR REPLACE TABLE season_bumps AS
WITH rel AS (
  SELECT
    e.game,
    e.event,
    e.launch_date,
    e.type,
    (d.day - e.launch_date) AS rel_day,
    d.avg_players
  FROM season_events e
  JOIN games_daily d
    ON d.game = e.game
   AND d.day BETWEEN e.launch_date - INTERVAL 29 DAY AND e.launch_date + INTERVAL 62 DAY
),
agg AS (
  SELECT
    game,
    event,
    launch_date,
    type,
    AVG(avg_players) FILTER (WHERE rel_day BETWEEN -29 AND -2) AS baseline_avg,
    AVG(avg_players) FILTER (WHERE rel_day BETWEEN 0 AND 6)    AS week1_avg,
    MAX(avg_players) FILTER (WHERE rel_day BETWEEN 0 AND 6)    AS peak_day_avg,
    AVG(avg_players) FILTER (WHERE rel_day BETWEEN 7 AND 13)   AS week2_avg,
    AVG(avg_players) FILTER (WHERE rel_day BETWEEN 28 AND 34)  AS day30_avg,
    AVG(avg_players) FILTER (WHERE rel_day BETWEEN 56 AND 62)  AS day60_avg
  FROM rel
  GROUP BY game, event, launch_date, type
)
SELECT
  game,
  event,
  launch_date,
  type,
  ROUND(baseline_avg)::BIGINT AS baseline_avg,
  ROUND(week1_avg)::BIGINT    AS week1_avg,
  ROUND(peak_day_avg)::BIGINT AS peak_day_avg,
  ROUND((peak_day_avg - baseline_avg) / baseline_avg * 100, 1) AS peak_lift_pct,
  ROUND((week1_avg    - baseline_avg) / baseline_avg * 100, 1) AS week1_lift_pct,
  ROUND((week2_avg    - baseline_avg) / baseline_avg * 100, 1) AS week2_lift_pct,
  ROUND((day30_avg    - baseline_avg) / baseline_avg * 100, 1) AS day30_lift_pct,
  ROUND((day60_avg    - baseline_avg) / baseline_avg * 100, 1) AS day60_lift_pct
FROM agg
ORDER BY game, launch_date;

SELECT * FROM season_bumps;
