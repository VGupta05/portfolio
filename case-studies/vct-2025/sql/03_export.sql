-- VCT Champions 2025 Paris: Step 3 — Export Small Clean CSVs for Python, Site & Tableau
-- Keep exports inside case-studies/vct-2025/data/ (small clean/aggregated tables only).

-- 1. Team-map table (176 rows: includes seed_pool, round_margin, within-team spread, Pillar 3 stats)
COPY (
    SELECT * FROM team_maps ORDER BY match_id, map_name, team_name
) TO 'data/team_maps.csv' (HEADER, DELIMITER ',');

-- 2. Clean economy joined with map win outcome (146 verified exact team-map rows)
COPY (
    WITH team_map_wins AS (
        SELECT DISTINCT
            p.match_id,
            p.map_name,
            perf.team_abbr,
            p.player_team AS team_name,
            p.won_map
        FROM clean_player_maps p
        JOIN clean_performance perf
            ON p.match_id = perf.match_id
           AND p.map_name = perf.map_name
           AND LOWER(TRIM(p.player_name)) = LOWER(TRIM(perf.player_name))
    )
    SELECT
        e.*,
        w.team_name,
        w.won_map
    FROM clean_economy e
    JOIN team_map_wins w
        ON e.match_id = w.match_id
       AND e.map_name = w.map_name
       AND UPPER(e.team_abbr) = UPPER(w.team_abbr)
    ORDER BY e.match_id, e.map_name, e.team_abbr
) TO 'data/economy_clean.csv' (HEADER, DELIMITER ',');

-- 3. Map-level veto & side-bias summary (7 rows: for Pillar 1 chart / Tableau)
COPY (
    SELECT
        m.map_name,
        m.times_played,
        m.attack_win_percent,
        m.defense_win_percent,
        COUNT(rm.match_id) AS picks,
        SUM(CASE WHEN rm.winner = rm.picked_by THEN 1 ELSE 0 END) AS picks_won,
        ROUND(100.0 * SUM(CASE WHEN rm.winner = rm.picked_by THEN 1 ELSE 0 END) / NULLIF(COUNT(rm.match_id), 0), 1) AS pick_win_pct
    FROM raw_maps_stats m
    LEFT JOIN raw_maps rm
        ON LOWER(TRIM(m.map_name)) = LOWER(TRIM(rm.map_name))
       AND rm.picked_by != 'Decider'
       AND rm.picked_by IS NOT NULL
    GROUP BY 1, 2, 3, 4
    ORDER BY m.times_played DESC
) TO 'data/map_summary.csv' (HEADER, DELIMITER ',');

-- 4. Clean numeric chart CSV for study.js (7 maps ordered from most Attack-sided to most Defense-sided)
COPY (
    SELECT
        m.map_name AS map,
        TRY_CAST(REPLACE(m.attack_win_percent, '%', '') AS DOUBLE) AS attack_pct,
        TRY_CAST(REPLACE(m.defense_win_percent, '%', '') AS DOUBLE) AS defense_pct,
        ROUND(100.0 * SUM(CASE WHEN rm.winner = rm.picked_by THEN 1 ELSE 0 END) / NULLIF(COUNT(rm.match_id), 0), 1) AS pick_win_pct
    FROM raw_maps_stats m
    LEFT JOIN raw_maps rm
        ON LOWER(TRIM(m.map_name)) = LOWER(TRIM(rm.map_name))
       AND rm.picked_by != 'Decider'
       AND rm.picked_by IS NOT NULL
    GROUP BY 1, 2, 3
    ORDER BY attack_pct DESC, map
) TO 'data/vct_chart.csv' (HEADER, DELIMITER ',');
