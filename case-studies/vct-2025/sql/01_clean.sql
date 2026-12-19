-- Load VCT Champions 2025 Paris CSVs (vlr.gg dataset, Sep 12 - Oct 6, 2025)
CREATE OR REPLACE TABLE raw_matches AS
SELECT * FROM read_csv_auto('../../../data-raw/vct-2025/archive/matches.csv');

CREATE OR REPLACE TABLE raw_overview AS
SELECT * FROM read_csv_auto('../../../data-raw/vct-2025/archive/detailed_matches_overview.csv');

CREATE OR REPLACE TABLE raw_maps AS
SELECT * FROM read_csv_auto('../../../data-raw/vct-2025/archive/detailed_matches_maps.csv');

CREATE OR REPLACE TABLE raw_maps_stats AS
SELECT * FROM read_csv_auto('../../../data-raw/vct-2025/archive/maps_stats.csv');

CREATE OR REPLACE TABLE raw_player_stats AS
SELECT * FROM read_csv_auto('../../../data-raw/vct-2025/archive/detailed_matches_player_stats.csv');

CREATE OR REPLACE TABLE raw_economy AS
SELECT * FROM read_csv_auto('../../../data-raw/vct-2025/archive/economy_data.csv');

CREATE OR REPLACE TABLE raw_performance AS
SELECT * FROM read_csv_auto('../../../data-raw/vct-2025/archive/performance_data.csv');

-- Per-map player rows only (880 rows = 88 maps x 10 players; drop 340 match-level summary rows)
CREATE OR REPLACE TABLE clean_player_maps AS
SELECT
  match_id,
  event_stage,
  UPPER(LEFT(TRIM(map_name), 1)) || LOWER(SUBSTR(TRIM(map_name), 2)) AS map_name,
  player_id,
  player_name,
  player_team,
  agent,
  map_winner,
  CASE WHEN player_team = map_winner THEN 1 ELSE 0 END AS won_map,
  TRY_CAST(rating AS DOUBLE) AS rating,
  TRY_CAST(acs AS DOUBLE) AS acs,
  TRY_CAST(k AS INT) AS k,
  TRY_CAST(d AS INT) AS d,
  TRY_CAST(a AS INT) AS a,
  TRY_CAST(kd_diff AS INT) AS kd_diff,
  TRY_CAST(REPLACE(kast, '%', '') AS DOUBLE) AS kast,
  TRY_CAST(adr AS DOUBLE) AS adr,
  TRY_CAST(REPLACE(hs_percent, '%', '') AS DOUBLE) AS hs_percent,
  TRY_CAST(fk AS INT) AS fk,
  TRY_CAST(fd AS INT) AS fd,
  TRY_CAST(fk_fd_diff AS INT) AS fk_fd_diff
FROM raw_player_stats
WHERE stat_type = 'map';

-- Multi-kills, clutches, and ECON rating per player-map (empty cells load as NULL)
CREATE OR REPLACE TABLE clean_performance AS
SELECT
  "Match ID" AS match_id,
  UPPER(LEFT(TRIM("Map"), 1)) || LOWER(SUBSTR(TRIM("Map"), 2)) AS map_name,
  TRIM("Player") AS player_name,
  TRIM("Team") AS team_abbr,
  TRIM("Agent") AS agent,
  COALESCE(TRY_CAST("2K" AS INT), 0)
    + COALESCE(TRY_CAST("3K" AS INT), 0)
    + COALESCE(TRY_CAST("4K" AS INT), 0)
    + COALESCE(TRY_CAST("5K" AS INT), 0) AS multikills,
  COALESCE(TRY_CAST("1v1" AS INT), 0)
    + COALESCE(TRY_CAST("1v2" AS INT), 0)
    + COALESCE(TRY_CAST("1v3" AS INT), 0)
    + COALESCE(TRY_CAST("1v4" AS INT), 0)
    + COALESCE(TRY_CAST("1v5" AS INT), 0) AS clutches,
  TRY_CAST("ECON" AS DOUBLE) AS econ_rating,
  COALESCE(TRY_CAST("PL" AS INT), 0) AS plants,
  COALESCE(TRY_CAST("DE" AS INT), 0) AS defuses
FROM raw_performance;

-- Parse '4 (2)' economy strings into played/won counts; case-sensitive filter drops
-- 'All Maps', 'for', and mislabeled lowercase match-total rows ('ascent', 'corrode')
CREATE OR REPLACE TABLE clean_economy AS
SELECT
  match_id,
  UPPER(LEFT(TRIM(map), 1)) || LOWER(SUBSTR(TRIM(map), 2)) AS map_name,
  TRIM("Team") AS team_abbr,
  TRY_CAST("Pistol Won" AS INT) AS pistols_won,
  TRY_CAST(REGEXP_EXTRACT("Eco (won)", '^(\d+)', 1) AS INT) AS eco_played,
  TRY_CAST(REGEXP_EXTRACT("Eco (won)", '\((\d+)\)', 1) AS INT) AS eco_won,
  TRY_CAST(REGEXP_EXTRACT("Semi-eco (won)", '^(\d+)', 1) AS INT) AS semi_eco_played,
  TRY_CAST(REGEXP_EXTRACT("Semi-eco (won)", '\((\d+)\)', 1) AS INT) AS semi_eco_won,
  TRY_CAST(REGEXP_EXTRACT("Semi-buy (won)", '^(\d+)', 1) AS INT) AS semi_buy_played,
  TRY_CAST(REGEXP_EXTRACT("Semi-buy (won)", '\((\d+)\)', 1) AS INT) AS semi_buy_won,
  TRY_CAST(REGEXP_EXTRACT("Full buy(won)", '^(\d+)', 1) AS INT) AS full_buy_played,
  TRY_CAST(REGEXP_EXTRACT("Full buy(won)", '\((\d+)\)', 1) AS INT) AS full_buy_won
FROM raw_economy
WHERE map IN ('Abyss', 'Ascent', 'Bind', 'Corrode', 'Haven', 'Lotus', 'Sunset');

-- Row count check
SELECT 'raw_maps' AS tbl, COUNT(*) AS n_rows FROM raw_maps
UNION ALL
SELECT 'clean_player_maps', COUNT(*) FROM clean_player_maps
UNION ALL
SELECT 'clean_performance', COUNT(*) FROM clean_performance
UNION ALL
SELECT 'clean_economy', COUNT(*) FROM clean_economy;
