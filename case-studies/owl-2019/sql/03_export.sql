-- Export clean 2019 map table and stage-by-stage rivalry summary for Python, site charts, and Tableau
COPY (
  SELECT * FROM clean_maps_2019 ORDER BY match_id, game_number
) TO 'data/maps_2019.csv' (HEADER, DELIMITER ',');

COPY (
  WITH team_map_results AS (
    SELECT stage, map_winner AS team_name, 1 AS won_map, winner_time_banked AS time_banked
    FROM clean_maps_2019
    WHERE is_draw = 0
    UNION ALL
    SELECT stage, map_loser AS team_name, 0 AS won_map, loser_time_banked AS time_banked
    FROM clean_maps_2019
    WHERE is_draw = 0
  ),
  ordered AS (
    SELECT
      CASE stage
        WHEN 'Overwatch League Stage 1' THEN 1
        WHEN 'Overwatch League Stage 1 Title Matches' THEN 2
        WHEN 'Overwatch League Stage 2' THEN 3
        WHEN 'Overwatch League Stage 2 Title Matches' THEN 4
        WHEN 'Overwatch League Stage 3' THEN 5
        WHEN 'Overwatch League Stage 3 Title Matches' THEN 6
        WHEN 'Overwatch League Stage 4' THEN 7
        WHEN 'Overwatch League 2019 Post-Season' THEN 8
      END AS stage_order,
      CASE stage
        WHEN 'Overwatch League Stage 1' THEN 'Stage 1'
        WHEN 'Overwatch League Stage 1 Title Matches' THEN 'S1 Playoffs'
        WHEN 'Overwatch League Stage 2' THEN 'Stage 2'
        WHEN 'Overwatch League Stage 2 Title Matches' THEN 'S2 Playoffs'
        WHEN 'Overwatch League Stage 3' THEN 'Stage 3'
        WHEN 'Overwatch League Stage 3 Title Matches' THEN 'S3 Playoffs'
        WHEN 'Overwatch League Stage 4' THEN 'Stage 4 (2-2-2)'
        WHEN 'Overwatch League 2019 Post-Season' THEN 'Post-Season'
      END AS stage_label,
      ROUND(100.0 * AVG(CASE WHEN team_name = 'San Francisco Shock' THEN won_map END), 1) AS shock_win_pct,
      ROUND(100.0 * AVG(CASE WHEN team_name = 'Vancouver Titans' THEN won_map END), 1) AS titans_win_pct,
      ROUND(AVG(CASE WHEN team_name = 'San Francisco Shock' THEN time_banked END), 1) AS shock_avg_bank,
      ROUND(AVG(CASE WHEN team_name = 'Vancouver Titans' THEN time_banked END), 1) AS titans_avg_bank
    FROM team_map_results
    GROUP BY stage
  )
  SELECT stage_label, shock_win_pct, titans_win_pct, shock_avg_bank, titans_avg_bank
  FROM ordered
  ORDER BY stage_order
) TO 'data/rivalry_stages.csv' (HEADER, DELIMITER ',');
