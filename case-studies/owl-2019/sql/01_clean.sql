-- Load Blizzard OWL Stats Lab map/round dataset (2018-2021)
CREATE OR REPLACE TABLE raw_owl AS
SELECT * FROM read_csv_auto('../../../data-raw/owl-2019/match_map_stats.csv');

-- Filter to 2019 season rounds (3,567 rows), tag GOATS vs. 2-2-2 Role Lock, and flag draws
CREATE OR REPLACE TABLE clean_rounds_2019 AS
SELECT
  match_id,
  game_number,
  map_round,
  TRIM(stage) AS stage,
  CASE
    WHEN stage LIKE '%Stage 4%' OR stage LIKE '%Post-Season%' THEN 'Role Lock (2-2-2)'
    ELSE 'GOATS (Stages 1-3)'
  END AS meta_era,
  TRIM(map_name) AS map_name,
  TRIM(team_one_name) AS team_one,
  TRIM(team_two_name) AS team_two,
  TRIM(match_winner) AS match_winner,
  TRIM(map_winner) AS map_winner,
  TRIM(map_loser) AS map_loser,
  CASE WHEN TRIM(map_winner) = 'draw' THEN 1 ELSE 0 END AS is_draw,
  TRIM(attacker) AS attacker,
  TRIM(defender) AS defender,
  COALESCE(attacker_time_banked, 0) AS attacker_time_banked,
  COALESCE(defender_time_banked, 0) AS defender_time_banked,
  COALESCE(attacker_payload_distance, 0) AS attacker_payload_distance,
  COALESCE(defender_payload_distance, 0) AS defender_payload_distance,
  winning_team_final_map_score,
  losing_team_final_map_score
FROM raw_owl
WHERE LEFT(CAST(round_start_time AS VARCHAR), 4) = '2019';

-- Roll up rounds to 2019 map grain (1,369 maps = 1 row per match_id + game_number)
CREATE OR REPLACE TABLE clean_maps_2019 AS
SELECT
  match_id,
  game_number,
  MAX(stage) AS stage,
  MAX(meta_era) AS meta_era,
  MAX(map_name) AS map_name,
  MAX(team_one) AS team_one,
  MAX(team_two) AS team_two,
  MAX(match_winner) AS match_winner,
  MAX(map_winner) AS map_winner,
  MAX(map_loser) AS map_loser,
  MAX(is_draw) AS is_draw,
  COUNT(*) AS rounds_played,
  COALESCE(MAX(CASE WHEN attacker = map_winner THEN attacker_time_banked END), 0) AS winner_time_banked,
  COALESCE(MAX(CASE WHEN attacker = map_loser THEN attacker_time_banked END), 0) AS loser_time_banked,
  MAX(winning_team_final_map_score) AS winner_score,
  MAX(losing_team_final_map_score) AS loser_score
FROM clean_rounds_2019
GROUP BY match_id, game_number;

-- Row count check
SELECT 'clean_rounds_2019' AS tbl, COUNT(*) AS n_rows FROM clean_rounds_2019
UNION ALL
SELECT 'clean_maps_2019', COUNT(*) FROM clean_maps_2019;
