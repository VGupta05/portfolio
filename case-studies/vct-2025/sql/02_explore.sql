-- Own map-pick win rate (excluding 16 decider maps)
SELECT
  COUNT(*) AS picked_maps,
  SUM(CASE WHEN winner = picked_by THEN 1 ELSE 0 END) AS picks_won,
  ROUND(100.0 * SUM(CASE WHEN winner = picked_by THEN 1 ELSE 0 END) / COUNT(*), 1) AS pick_win_pct
FROM raw_maps
WHERE picked_by != 'Decider' AND picked_by IS NOT NULL;

-- Attack vs. Defense leans and own map-pick win rate by map
SELECT
  m.map_name,
  m.times_played,
  m.attack_win_percent,
  m.defense_win_percent,
  COUNT(rm.match_id) AS picked_maps,
  ROUND(100.0 * SUM(CASE WHEN rm.winner = rm.picked_by THEN 1 ELSE 0 END) / NULLIF(COUNT(rm.match_id), 0), 1) AS pick_win_pct
FROM raw_maps_stats m
LEFT JOIN raw_maps rm
  ON LOWER(TRIM(m.map_name)) = LOWER(TRIM(rm.map_name))
 AND rm.picked_by != 'Decider'
 AND rm.picked_by IS NOT NULL
GROUP BY 1, 2, 3, 4
ORDER BY m.times_played DESC;

-- Map win rate by pistol rounds won (0, 1, 2) across verified team-map rows
WITH team_map_wins AS (
  SELECT DISTINCT
    p.match_id,
    p.map_name,
    perf.team_abbr,
    p.player_team,
    p.won_map
  FROM clean_player_maps p
  JOIN clean_performance perf
    ON p.match_id = perf.match_id
   AND p.map_name = perf.map_name
   AND LOWER(TRIM(p.player_name)) = LOWER(TRIM(perf.player_name))
)
SELECT
  e.pistols_won,
  COUNT(*) AS team_maps,
  SUM(w.won_map) AS maps_won,
  ROUND(100.0 * SUM(w.won_map) / COUNT(*), 1) AS map_win_pct
FROM clean_economy e
JOIN team_map_wins w
  ON e.match_id = w.match_id
 AND e.map_name = w.map_name
 AND UPPER(e.team_abbr) = UPPER(w.team_abbr)
GROUP BY e.pistols_won
ORDER BY e.pistols_won;

-- Round win rate by buy tier
SELECT
  SUM(eco_played) AS eco_played,
  SUM(eco_won) AS eco_won,
  ROUND(100.0 * SUM(eco_won) / NULLIF(SUM(eco_played), 0), 1) AS eco_win_pct,
  ROUND(100.0 * SUM(semi_eco_won) / NULLIF(SUM(semi_eco_played), 0), 1) AS semi_eco_win_pct,
  ROUND(100.0 * SUM(semi_buy_won) / NULLIF(SUM(semi_buy_played), 0), 1) AS semi_buy_win_pct,
  ROUND(100.0 * SUM(full_buy_won) / NULLIF(SUM(full_buy_played), 0), 1) AS full_buy_win_pct
FROM clean_economy;

-- Team-map rollup (176 rows) with Liquipedia seeding pools, round margin, and within-team spread
CREATE OR REPLACE TABLE team_seeds AS
SELECT * FROM read_csv_auto('data/team_seeds.csv');

CREATE OR REPLACE TABLE team_maps AS
SELECT
  p.match_id,
  MAX(TRIM(REGEXP_REPLACE(p.event_stage, '\s+', ' ', 'g'))) AS event_stage,
  p.map_name,
  p.player_team AS team_name,
  MAX(s.region) AS region,
  MAX(s.seed_pool) AS seed_pool,
  MAX(p.won_map) AS won_map,
  MAX(ABS(
    TRY_CAST(SPLIT_PART(rm.score, '-', 1) AS INT)
    - TRY_CAST(SPLIT_PART(rm.score, '-', 2) AS INT)
  )) AS round_margin,
  ROUND(AVG(p.rating), 3) AS avg_rating,
  ROUND(AVG(p.kast), 2) AS avg_kast,
  MIN(p.kast) AS min_kast,
  ROUND(MAX(p.kast) - MIN(p.kast), 2) AS kast_spread,
  ROUND(AVG(p.adr), 2) AS avg_adr,
  MAX(p.adr) AS max_adr,
  ROUND(MAX(p.adr) - MIN(p.adr), 2) AS adr_spread,
  SUM(p.fk) AS team_fk,
  SUM(p.fd) AS team_fd,
  SUM(p.fk_fd_diff) AS team_fk_fd_diff,
  ROUND(AVG(p.hs_percent), 2) AS avg_hs_pct,
  SUM(COALESCE(perf.multikills, 0)) AS team_multikills,
  SUM(COALESCE(perf.clutches, 0)) AS team_clutches,
  ROUND(AVG(perf.econ_rating), 2) AS avg_econ_rating
FROM clean_player_maps p
LEFT JOIN clean_performance perf
  ON p.match_id = perf.match_id
 AND p.map_name = perf.map_name
 AND LOWER(TRIM(p.player_name)) = LOWER(TRIM(perf.player_name))
LEFT JOIN team_seeds s
  ON p.player_team = s.team_name
LEFT JOIN raw_maps rm
  ON p.match_id = rm.match_id
 AND LOWER(TRIM(p.map_name)) = LOWER(TRIM(rm.map_name))
GROUP BY 1, 3, 4;

-- Winners vs. losers comparison across all 88 maps
SELECT
  won_map,
  COUNT(*) AS n_team_maps,
  ROUND(AVG(avg_kast), 1) AS avg_kast,
  ROUND(AVG(min_kast), 1) AS min_kast_floor,
  ROUND(AVG(avg_adr), 1) AS avg_adr,
  ROUND(AVG(max_adr), 1) AS max_adr_ceiling,
  ROUND(AVG(team_fk_fd_diff), 2) AS avg_fk_fd_diff,
  ROUND(AVG(team_multikills), 2) AS avg_multikills,
  ROUND(AVG(team_clutches), 2) AS avg_clutches,
  ROUND(AVG(avg_econ_rating), 1) AS avg_econ_rating
FROM team_maps
GROUP BY won_map
ORDER BY won_map DESC;
