-- San Francisco Shock vs. Vancouver Titans map win % across every 2019 stage (excluding draws)
WITH team_map_results AS (
  SELECT match_id, game_number, stage, meta_era, map_name, map_winner AS team_name, 1 AS won_map, winner_time_banked AS time_banked
  FROM clean_maps_2019
  WHERE is_draw = 0
  UNION ALL
  SELECT match_id, game_number, stage, meta_era, map_name, map_loser AS team_name, 0 AS won_map, loser_time_banked AS time_banked
  FROM clean_maps_2019
  WHERE is_draw = 0
)
SELECT
  stage,
  team_name,
  COUNT(*) AS decisive_maps,
  SUM(won_map) AS maps_won,
  ROUND(100.0 * SUM(won_map) / COUNT(*), 1) AS map_win_pct,
  ROUND(AVG(time_banked), 1) AS avg_time_banked_sec
FROM team_map_results
WHERE team_name IN ('San Francisco Shock', 'Vancouver Titans')
GROUP BY stage, team_name
ORDER BY stage, team_name;

-- Head-to-head: every Shock vs. Titans series in 2019
SELECT
  stage,
  match_id,
  COUNT(*) AS maps_played,
  SUM(CASE WHEN map_winner = 'San Francisco Shock' THEN 1 ELSE 0 END) AS shock_maps,
  SUM(CASE WHEN map_winner = 'Vancouver Titans' THEN 1 ELSE 0 END) AS titans_maps
FROM clean_maps_2019
WHERE (team_one = 'San Francisco Shock' AND team_two = 'Vancouver Titans')
   OR (team_one = 'Vancouver Titans' AND team_two = 'San Francisco Shock')
GROUP BY stage, match_id
ORDER BY match_id;

-- Time bank dominance: win rate when one team banks more Attack time than their opponent
SELECT
  COUNT(*) AS maps_with_time_edge,
  SUM(CASE WHEN winner_time_banked > loser_time_banked THEN 1 ELSE 0 END) AS higher_bank_won,
  ROUND(100.0 * SUM(CASE WHEN winner_time_banked > loser_time_banked THEN 1 ELSE 0 END) / COUNT(*), 1) AS higher_bank_win_pct
FROM clean_maps_2019
WHERE is_draw = 0
  AND winner_time_banked != loser_time_banked
  AND (winner_time_banked > 0 OR loser_time_banked > 0);

-- 2-2-2 Role Lock shift: GOATS (Stages 1-3) vs. Role Lock (Stage 4 + Post-Season)
SELECT
  meta_era,
  COUNT(*) AS total_maps,
  ROUND(100.0 * SUM(is_draw) / COUNT(*), 1) AS draw_pct,
  ROUND(AVG(rounds_played), 2) AS avg_rounds,
  ROUND(AVG(CASE WHEN is_draw = 0 THEN winner_time_banked END), 1) AS avg_winner_bank_sec
FROM clean_maps_2019
GROUP BY meta_era
ORDER BY meta_era;
