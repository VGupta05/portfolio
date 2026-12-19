-- Export small aggregated CSVs for the site chart and Python cross-check.

COPY (
  SELECT day, obs, avg_players AS avg, peak_players AS peak, game, label
  FROM games_daily
  ORDER BY game, day
) TO 'data/games_daily.csv' (HEADER);

COPY (
  SELECT * FROM season_bumps ORDER BY game, launch_date
) TO 'data/season_bumps.csv' (HEADER);

-- Weekly average indexed to Jan 2018 (first 4 weeks = 100)
COPY (
  WITH wk AS (
    SELECT
      DATE_TRUNC('week', day)::DATE AS period,
      game,
      AVG(avg_players) AS avg_w
    FROM games_daily
    WHERE day BETWEEN DATE '2017-12-18' AND DATE '2020-08-09'
    GROUP BY period, game
  ),
  base AS (
    SELECT game, AVG(avg_w) AS base_avg
    FROM wk
    WHERE period BETWEEN DATE '2018-01-01' AND DATE '2018-01-22'
    GROUP BY game
  )
  SELECT
    STRFTIME(wk.period, '%Y-%m-%d') AS period,
    ROUND(MAX(CASE WHEN wk.game = 'gta_v'         THEN wk.avg_w / b.base_avg * 100 END), 1) AS gta_v_idx,
    ROUND(MAX(CASE WHEN wk.game = 'csgo'          THEN wk.avg_w / b.base_avg * 100 END), 1) AS csgo_idx,
    ROUND(MAX(CASE WHEN wk.game = 'rocket_league' THEN wk.avg_w / b.base_avg * 100 END), 1) AS rocket_league_idx
  FROM wk
  JOIN base b ON b.game = wk.game
  GROUP BY wk.period
  ORDER BY wk.period
) TO 'data/games_chart.csv' (HEADER);
