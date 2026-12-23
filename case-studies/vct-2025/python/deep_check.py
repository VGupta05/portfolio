"""VCT Champions 2025 Paris — Deeper Data Science Significance Checks.

Tests whether headline Champions Paris findings (n = 88 maps) clear statistical
significance or sit within small-tournament noise:
  1. Pillar 1 (Map Veto): Exact binomial test vs. 50% coin flip + 95% Wilson CI,
     plus split by pre-tournament seed favorite vs. underdog.
  2. Pillar 2 (Pistols): exact binomial test, one row per map, on the team that
     won both pistols (all maps + close maps <= 4).
  3. Pillar 3 (Structure vs. Opening Duels vs. Heroics): 1,000-shuffle
     within-map permutation test on standardized logistic regression weights.
"""
from pathlib import Path
import numpy as np
import pandas as pd
from scipy import stats
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from model import add_differentials

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
RAW_MAPS_PATH = Path(__file__).resolve().parent.parent.parent.parent.parent / "data-raw" / "vct-2025" / "archive" / "detailed_matches_maps.csv"


def wilson_ci(k: int, n: int, z: float = 1.96) -> tuple[float, float]:
    p = k / n
    denom = 1 + z**2 / n
    center = (p + z**2 / (2 * n)) / denom
    half = z * np.sqrt((p * (1 - p) + z**2 / (4 * n)) / n) / denom
    return round((center - half) * 100, 1), round((center + half) * 100, 1)


def main() -> None:
    results = []

    # 1. Pillar 1: Map Veto binomial test + seed favorite vs. underdog split
    maps = pd.read_csv(RAW_MAPS_PATH)
    seeds = pd.read_csv(DATA_DIR / "team_seeds.csv").set_index("team_name")["seed_pool"].to_dict()
    tm = pd.read_csv(DATA_DIR / "team_maps.csv")

    picked = maps[maps["picked_by"].notna() & (maps["picked_by"] != "Decider")].copy()
    picked["pick_won"] = (picked["winner"] == picked["picked_by"]).astype(int)
    n_picks = len(picked)
    k_wins = int(picked["pick_won"].sum())
    p_binom = stats.binomtest(k_wins, n_picks, p=0.5, alternative="two-sided").pvalue
    lo, hi = wilson_ci(k_wins, n_picks)
    print(f"=== Check 1: Map-Pick Win Rate ===")
    print(f"All picked maps: {k_wins}/{n_picks} ({k_wins/n_picks*100:.1f}%), 95% Wilson CI [{lo}%, {hi}%], p = {p_binom:.4f}")
    results.append({
        "check": "Map-pick win rate vs 50%",
        "estimate": f"{k_wins}/{n_picks} ({k_wins/n_picks*100:.1f}%)",
        "ci_or_detail": f"95% Wilson CI [{lo}%, {hi}%]",
        "p_value": round(p_binom, 4),
        "significant_05": p_binom < 0.05,
    })

    # Seed favorite vs. underdog on their own map pick
    # Identify opponent on each picked map via team_maps
    opp_lookup = {}
    for (mid, mname), g in tm.groupby(["match_id", "map_name"]):
        teams = g["team_name"].tolist()
        if len(teams) == 2:
            opp_lookup[(mid, mname.lower(), teams[0])] = teams[1]
            opp_lookup[(mid, mname.lower(), teams[1])] = teams[0]

    fav_rows = []
    for _, r in picked.iterrows():
        picker = r["picked_by"]
        opp = opp_lookup.get((r["match_id"], str(r["map_name"]).strip().lower(), picker))
        if picker in seeds and opp in seeds:
            if seeds[picker] < seeds[opp]:
                bucket = "Higher seed picking"
            elif seeds[picker] > seeds[opp]:
                bucket = "Lower seed picking"
            else:
                bucket = "Same seed pool"
            fav_rows.append({"bucket": bucket, "pick_won": r["pick_won"]})
    fav_df = pd.DataFrame(fav_rows)
    for b, g in fav_df.groupby("bucket"):
        print(f"  {b:22s}: {int(g['pick_won'].sum())}/{len(g)} ({g['pick_won'].mean()*100:.1f}%)")

    # 2. Pillar 2: Pistol rounds chi-square test (0 vs 1 vs 2 pistols)
    econ = pd.read_csv(DATA_DIR / "economy_clean.csv")
    econ_m = econ.merge(tm[['match_id', 'map_name', 'team_name', 'round_margin']], on=['match_id', 'map_name', 'team_name'], how='left')
    print('\n=== Check 2: Pistol Rounds -> Map Win Rate ===')
    for pw, g in econ_m.groupby('pistols_won'):
        print(f'  {pw} pistols: {int(g["won_map"].sum())}/{len(g)} ({g["won_map"].mean()*100:.1f}%)')
    # Both teams on a map share one result, so test once per map: did the team that won both pistols win the map?
    both = econ_m[econ_m['pistols_won'] == 2]
    slices = [('all', both), ('close (<= 4 rounds)', both[both['round_margin'] <= 4]), ('not close', both[both['round_margin'] > 4])]
    for name, g in slices:
        k, n = int(g['won_map'].sum()), len(g)
        lo, hi = wilson_ci(k, n)
        p = stats.binomtest(k, n).pvalue
        print(f'  Won both pistols, {name}: {k}/{n} maps ({k/n*100:.1f}%), 95% CI [{lo}%, {hi}%], p = {p:.3f}')
        results.append({'check': f'Won both pistols -> won map, {name}', 'estimate': f'{k}/{n} ({k/n*100:.1f}%)',
                        'ci_or_detail': f'95% Wilson CI [{lo}%, {hi}%]', 'p_value': round(p, 4), 'significant_05': p < 0.05})

    # 3. Pillar 3: 1,000-shuffle within-map permutation test on standardized weights
    df = add_differentials(tm)
    feats = [
        "kast_diff", "adr_diff", "fk_fd_diff", "clutches_diff",
        "min_kast_diff", "multikills_diff", "prior_rating_diff", "seed_diff"
    ]
    # Keep 1 row per map (randomly oriented? No, use all 176 symmetric rows and flip both rows of each map together!)
    map_keys = df[["match_id", "map_name"]].drop_duplicates().reset_index(drop=True)
    map_id_col = df.merge(map_keys.reset_index(), on=["match_id", "map_name"])["index"].to_numpy()

    X = df[feats].to_numpy()
    y = df["won_map"].to_numpy()
    pipe = make_pipeline(StandardScaler(), LogisticRegression(C=0.5, max_iter=1000))
    pipe.fit(X, y)
    obs_coefs = pipe.named_steps["logisticregression"].coef_[0]
    obs_gap = obs_coefs[0] - obs_coefs[2]  # KAST vs FK-FD

    rng = np.random.default_rng(42)
    n_perm = 1000
    perm_coefs = np.zeros((n_perm, len(feats)))
    for i in range(n_perm):
        # Flip winner/loser label randomly per map (preserves zero-sum symmetry of each map)
        flips = rng.integers(0, 2, size=len(map_keys))
        y_perm = np.where(flips[map_id_col] == 1, 1 - y, y)
        p_pipe = make_pipeline(StandardScaler(), LogisticRegression(C=0.5, max_iter=1000))
        p_pipe.fit(X, y_perm)
        perm_coefs[i] = p_pipe.named_steps["logisticregression"].coef_[0]

    print(f"\n=== Check 3: 1,000-Shuffle Permutation Test (n=88 maps) ===")
    for idx, f in enumerate(feats):
        p_emp = (np.sum(np.abs(perm_coefs[:, idx]) >= abs(obs_coefs[idx])) + 1) / (n_perm + 1)
        print(f"  {f:20s} | obs coef = {obs_coefs[idx]:+.3f} | perm p = {p_emp:.4f}")
        results.append({
            "check": f"Permutation: {f}",
            "estimate": f"{obs_coefs[idx]:+.3f} log-odds/SD",
            "ci_or_detail": f"1,000 map-level shuffles",
            "p_value": round(p_emp, 4),
            "significant_05": p_emp < 0.05,
        })

    # 8 stats were tested at once, so hold them to a stricter bar (Holm)
    tested = sorted([r for r in results if r['check'].startswith('Permutation: ')], key=lambda r: r['p_value'])
    passing = True
    print('  After the Holm correction for 8 tests:')
    for rank, r in enumerate(tested):
        passing = passing and r['p_value'] * (len(tested) - rank) < 0.05
        print(f'    {r["check"][13:]:20s} {"holds up" if passing else "does not"}')

    # Opening duels on close maps: is the winners' average different from even?
    close_w = df[(df['round_margin'] <= 4) & (df['won_map'] == 1)]['fk_fd_diff']
    ci = stats.ttest_1samp(close_w, 0).confidence_interval()
    print(f'  Close-map winners FK-FD: {close_w.mean():+.2f}, 95% CI [{ci.low:.2f}, {ci.high:.2f}] (n={len(close_w)})')
    w = df[df['won_map'] == 1]['seed_diff']
    print(f'  Maps won by the higher seed: {(w > 0).sum()}, by the lower seed: {(w < 0).sum()}')

    # Gap between KAST and FK-FD
    perm_gaps = perm_coefs[:, 0] - perm_coefs[:, 2]
    p_gap = (np.sum(np.abs(perm_gaps) >= abs(obs_gap)) + 1) / (n_perm + 1)
    print(f"  Gap (KAST - FK-FD)   | obs gap  = {obs_gap:+.3f} | perm p = {p_gap:.4f}")
    results.append({
        "check": "Permutation gap: KAST vs FK-FD",
        "estimate": f"{obs_gap:+.3f} log-odds/SD",
        "ci_or_detail": "Does KAST beat FK-FD beyond chance?",
        "p_value": round(p_gap, 4),
        "significant_05": p_gap < 0.05,
    })

    out_path = DATA_DIR / "deep_check_results.csv"
    pd.DataFrame(results).to_csv(out_path, index=False)
    print(f"\nSaved {out_path}.")


if __name__ == "__main__":
    main()
