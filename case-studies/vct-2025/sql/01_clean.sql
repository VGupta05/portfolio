-- VCT Champions 2025 Paris: Step 1 — Load & Clean
-- Run from: case-studies/vct-2025/
-- Command:  duckdb ../../../data-raw/vct-2025/vct.duckdb
-- Inside DuckDB: .read sql/01_clean.sql
--
-- Real data traps to catch as you fill in the ___ blanks:
--   1. detailed_matches_player_stats.csv mixes two grains:
--      stat_type = 'map'     (880 rows = 88 maps x 10 players)
--      stat_type = 'overall' (340 rows = 34 matches x 10 players, map_name is NULL)
--   2. kast and hs_percent are strings like '88%' and '20%' — strip '%' and cast to DOUBLE.
--   3. economy_data.csv has:
--      - 'All Maps' summary rows (52 rows) mixed with per-map rows
--      - Garbage scraped rows where map = 'for' (2 rows)
--      - Mixed map casing ('Ascent' vs 'ascent', 'Corrode' vs 'corrode')
--      - Combined strings like '4 (2)' meaning 4 rounds played, 2 won
--      - Subtle header typo: 'Full buy(won)' has NO space before '(won)'!
--   4. performance_data.csv has 880 player-map rows with 2K/3K/4K/5K, 1v1..1v5 clutches, and ECON.
--      Empty cells in 2K..1v5 load as NULL, so wrap them with COALESCE(..., 0).

-- =============================================================================
-- 1. Load raw tables (already wired for you — check paths!)
-- =============================================================================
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

-- =============================================================================
-- 2. Clean player-map table (expect 880 rows = 88 maps x 10 players)
-- =============================================================================
CREATE OR REPLACE TABLE clean_player_maps AS
SELECT
    match_id,
    event_stage,
    -- BLANK 1: Normalize map_name casing and whitespace (DuckDB doesn't have INITCAP!)
    -- Hint: UPPER(LEFT(TRIM(col), 1)) || LOWER(SUBSTR(TRIM(col), 2))
    UPPER(LEFT(TRIM(map_name), 1)) || LOWER(SUBSTR(TRIM(map_name), 2)) AS map_name,
    player_id,
    player_name,
    player_team,
    agent,
    map_winner,
    -- BLANK 2: Binary target won_map: 1 if player_team = map_winner else 0
    CASE WHEN player_team = map_winner THEN 1 ELSE 0 END AS won_map,
    TRY_CAST(rating AS DOUBLE) AS rating,
    TRY_CAST(acs AS DOUBLE) AS acs,
    TRY_CAST(k AS INT) AS k,
    TRY_CAST(d AS INT) AS d,
    TRY_CAST(a AS INT) AS a,
    TRY_CAST(kd_diff AS INT) AS kd_diff,
    -- BLANK 3: Strip '%' from kast and hs_percent and cast to DOUBLE
    -- Hint: TRY_CAST(REPLACE(col, '%', '') AS DOUBLE)
    TRY_CAST(REPLACE(kast, '%', '') AS DOUBLE) AS kast,
    TRY_CAST(adr AS DOUBLE) AS adr,
    TRY_CAST(REPLACE(hs_percent, '%', '') AS DOUBLE) AS hs_percent,
    TRY_CAST(fk AS INT) AS fk,
    TRY_CAST(fd AS INT) AS fd,
    TRY_CAST(fk_fd_diff AS INT) AS fk_fd_diff
FROM raw_player_stats
-- BLANK 4: Keep only per-map rows (drop 'overall' match summary rows)
WHERE stat_type = 'map';

-- =============================================================================
-- 3. Clean performance table (expect 880 rows: multi-kills, clutches, ECON)
-- =============================================================================
CREATE OR REPLACE TABLE clean_performance AS
SELECT
    "Match ID" AS match_id,
    UPPER(LEFT(TRIM("Map"), 1)) || LOWER(SUBSTR(TRIM("Map"), 2)) AS map_name,
    TRIM("Player") AS player_name,
    TRIM("Team") AS team_abbr,
    TRIM("Agent") AS agent,
    -- BLANK 5: Combine multi-kills (2K + 3K + 4K + 5K), handling NULLs with COALESCE(..., 0)
    COALESCE(TRY_CAST("2K" AS INT), 0)
        + COALESCE(TRY_CAST("3K" AS INT), 0)
        + COALESCE(TRY_CAST("4K" AS INT), 0)
        + COALESCE(TRY_CAST("5K" AS INT), 0) AS multikills,
    -- BLANK 6: Combine clutches (1v1 + 1v2 + 1v3 + 1v4 + 1v5), handling NULLs with COALESCE(..., 0)
    COALESCE(TRY_CAST("1v1" AS INT), 0)
        + COALESCE(TRY_CAST("1v2" AS INT), 0)
        + COALESCE(TRY_CAST("1v3" AS INT), 0)
        + COALESCE(TRY_CAST("1v4" AS INT), 0)
        + COALESCE(TRY_CAST("1v5" AS INT), 0) AS clutches,
    TRY_CAST("ECON" AS DOUBLE) AS econ_rating,
    COALESCE(TRY_CAST("PL" AS INT), 0) AS plants,
    COALESCE(TRY_CAST("DE" AS INT), 0) AS defuses
FROM raw_performance;

-- =============================================================================
-- 4. Clean economy table (expect 176 rows = 88 maps x 2 teams)
--    Hint for '4 (2)' strings:
--      played: TRY_CAST(REGEXP_EXTRACT("Eco (won)", '^(\d+)', 1) AS INT)
--      won:    TRY_CAST(REGEXP_EXTRACT("Eco (won)", '\((\d+)\)', 1) AS INT)
-- =============================================================================
CREATE OR REPLACE TABLE clean_economy AS
SELECT
    match_id,
    UPPER(LEFT(TRIM(map), 1)) || LOWER(SUBSTR(TRIM(map), 2)) AS map_name,
    TRIM("Team") AS team_abbr,
    TRY_CAST("Pistol Won" AS INT) AS pistols_won,
    TRY_CAST(REGEXP_EXTRACT("Eco (won)", '^(\d+)', 1) AS INT) AS eco_played,
    TRY_CAST(REGEXP_EXTRACT("Eco (won)", '\((\d+)\)', 1) AS INT) AS eco_won,
    -- BLANK 7: Parse Semi-eco (won), Semi-buy (won), and Full buy(won) the same way
    TRY_CAST(REGEXP_EXTRACT("Semi-eco (won)", '^(\d+)', 1) AS INT) AS semi_eco_played,
    TRY_CAST(REGEXP_EXTRACT("Semi-eco (won)", '\((\d+)\)', 1) AS INT) AS semi_eco_won,
    TRY_CAST(REGEXP_EXTRACT("Semi-buy (won)", '^(\d+)', 1) AS INT) AS semi_buy_played,
    TRY_CAST(REGEXP_EXTRACT("Semi-buy (won)", '\((\d+)\)', 1) AS INT) AS semi_buy_won,
    TRY_CAST(REGEXP_EXTRACT("Full buy(won)", '^(\d+)', 1) AS INT) AS full_buy_played,
    TRY_CAST(REGEXP_EXTRACT("Full buy(won)", '\((\d+)\)', 1) AS INT) AS full_buy_won
FROM raw_economy
-- BLANK 8: Drop summary rows ('All Maps') and scraped garbage ('for')
WHERE map IN ('Abyss', 'Ascent', 'Bind', 'Corrode', 'Haven', 'Lotus', 'Sunset');

-- =============================================================================
-- 5. Sanity checks — run after filling blanks!
--    Target counts: raw_maps = 88, clean_player_maps = 880,
--                   clean_performance = 880, clean_economy = 176
-- =============================================================================
SELECT 'raw_maps' AS tbl, COUNT(*) AS n_rows FROM raw_maps
UNION ALL
SELECT 'clean_player_maps', COUNT(*) FROM clean_player_maps
UNION ALL
SELECT 'clean_performance', COUNT(*) FROM clean_performance
UNION ALL
SELECT 'clean_economy', COUNT(*) FROM clean_economy;
