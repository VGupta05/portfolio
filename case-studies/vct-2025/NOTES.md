# VCT Champions 2025 Paris — Coach's Analytical Memo

Raw data: `../../../data-raw/vct-2025/archive/` (11 CSVs, 34 matches, 88 maps, 81 players, CC BY 4.0 from vlr.gg).
DuckDB database (stays outside repo): `../../../data-raw/vct-2025/vct.duckdb`.

## How Tier 1 Coaches & Analysts Actually Think
Based on how Tier 1 VCT coaches and analysts (Sliggy, Mini, Potter, Alecks, Thinking Man's Valorant, RIB.gg / VLR workflows) prep before matches and diagnose VODs afterward, pro analysis breaks into **three decision pillars** — not raw K/D box scores:

1. **Pillar 1 — Veto & Side Prep (Pre-Match):**
   - Coaches spend hours on map bans/picks (`pick_ban_info`) and Attack vs. Defense side leans (`maps_stats.csv`).
   - *Core question:* At Champions 2025, did picking your own map actually produce a statistically real edge over a 50/50 coin flip once top teams anti-stratted each other — and which maps leaned hardest Attack vs. Defense?
2. **Pillar 2 — Economy, Pistols & "Coach's Fingerprint" (Macro Tempo):**
   - Sliggy calls **pistol rounds, bonus/eco conversions, and buy discipline** the clearest fingerprint of a coach's prep.
   - *Core question:* How sharply does winning 0 vs. 1 vs. 2 pistols swing map win probability? Across `Eco`, `Semi-eco`, `Semi-buy`, and `Full buy` (`economy_data.csv`), where do teams actually win or bleed rounds?
3. **Pillar 3 — Structure vs. Heroics (VOD Review — Floor vs. Ceiling):**
   - Coaches constantly debate **structured team trading (`KAST` — Kill, Assist, Survive, Traded; fewer un-traded deaths)** vs. **opening-duel aggression (`FK-FD`)** vs. **star-player heroics (top-fragger `ADR`, multi-kills `2K–5K`, and clutches `1v1–1v5` from `performance_data.csv`)**.
   - *Core question:* Put on the exact same standardized scale, what actually separates map winners from losers — raising your team's trading floor (`KAST`), winning opening duels (`FK-FD`), raw damage (`ADR`), or star heroics (multi-kills / clutches)?

## Deeper Data Science Checks (Small-Sample Rigor on n = 88 maps)
Champions Paris is a single tournament (`n = 88` maps across `34` matches). Real data scientists don't overclaim on small samples, so we run:
1. **Within-map team differentials + Match-grouped CV (`GroupKFold` by `match_id`):**
   - Aggregate to team-map level (`176` rows, or `88` head-to-head map differentials) so winning and losing stats from the same match never leak across train/test folds.
   - Compare standardized `LogisticRegression` models: Opening Duels (`fk_fd_diff`) vs. Firepower & Heroics (`adr`, `multikills`, `clutches`, `hs_percent`) vs. Team Trading Structure (`avg_kast`, `min_kast` floor) vs. Full Model (ROC AUC + accuracy).
2. **Exact Binomial Test + 95% Wilson CI:** Test whether map-pick win rate beats 50% by more than random noise.
3. **Fisher's Exact / Chi-Square Test:** Test whether pistol-round advantage (0 / 1 / 2 pistols) significantly predicts map wins.
4. **Match-Grouped Permutation Test (1,000 shuffles):** Check whether the #1 standardized predictor genuinely beats #2 on 88 maps or if the gap is within tournament noise.

## Charts, Tableau Public & Easter Egg
- **Site scrolly chart (`study.json`):** Driven by a compact CSV in `data/` (e.g., standardized win-driver comparison or buy-tier / map-side breakdown), styled with the Shelf Tag palette.
- **Tableau Public ("Coach's Scouting Board", 2 sheets, `1100 x 680` fixed size to fit the `720px` iframe):**
  - **Sheet 1:** Economy & Buy-Tier conversion (`Eco`, `Semi-eco`, `Semi-buy`, `Full buy`) + pistol-round map win rates (`economy_clean.csv`).
  - **Sheet 2:** Structure vs. Heroics — winning vs. losing team gaps or standardized model weights with CIs (`team_maps.csv` / `deep_check_results.csv`).
- **Cursor easter egg (scoped to `vct-2025` page only):** Valorant ADS crosshair.

## Checklist
- [ ] Fill in and run `sql/01_clean.sql` (catch `stat_type = 'map'`, `'All Maps'`, `'for'`, map casing, `'4 (2)'`, `'%'`, and `'Full buy(won)'`).
- [ ] Fill in and run `sql/02_explore.sql` (Pillars 1, 2, and 3).
- [ ] Fill in and run `sql/03_export.sql` (export small clean CSVs into `data/`).
- [ ] Complete `python/model.py` (team-map differentials + `GroupKFold` standardized logistic regression).
- [ ] Complete `python/deep_check.py` (binomial/Wilson CI, pistol test, 1,000-shuffle permutation test).
- [ ] Build 2-sheet Tableau Public "Coach's Scouting Board" + mobile screenshot.
- [ ] Wire `index.html`, `study.json`, `data/studies.json`, `sitemap.xml`, Valorant crosshair cursor, run `check_links.py` & `check_studies.py`, and launch!
