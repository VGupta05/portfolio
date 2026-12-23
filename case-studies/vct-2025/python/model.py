"""VCT Champions 2025 Paris — Pillar 3: Structure vs. Opening Duels vs. Heroics.

Models head-to-head within-map differentials (team minus opponent on each of the
88 maps) with 5 folds split by match_id, so maps from the same series never sit
in both train and test. Scores are the average of 60 different splits.

Controls for:
  - Pre-tournament seeding pool gap (official Liquipedia Pools 1-4)
  - Out-of-map tournament rating gap (leave-one-map-out proxy for team strength)
  - Within-team player spread (min_kast floor, kast_spread, adr_spread)
  - Close-map slice (round_margin <= 4) and Playoffs-only slice
"""
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
TEAM_MAPS_PATH = DATA_DIR / "team_maps.csv"


def add_differentials(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    # Leave-one-map-out team rating: average rating across all OTHER maps played by that team
    team_sum = df.groupby("team_name")["avg_rating"].transform("sum")
    team_cnt = df.groupby("team_name")["avg_rating"].transform("count")
    df["lomo_rating"] = np.where(team_cnt > 1, (team_sum - df["avg_rating"]) / (team_cnt - 1), df["avg_rating"])

    # Self-join on (match_id, map_name) to get opponent row for every team-map
    opp = df.merge(
        df,
        on=["match_id", "map_name"],
        suffixes=("", "_opp"),
    )
    opp = opp[opp["team_name"] != opp["team_name_opp"]].copy()

    # Positive seed_diff means THIS team had a stronger (lower-numbered) pre-tournament seed
    opp["seed_diff"] = opp["seed_pool_opp"] - opp["seed_pool"]
    opp["prior_rating_diff"] = opp["lomo_rating"] - opp["lomo_rating_opp"]
    opp["kast_diff"] = opp["avg_kast"] - opp["avg_kast_opp"]
    opp["min_kast_diff"] = opp["min_kast"] - opp["min_kast_opp"]
    opp["kast_spread_diff"] = opp["kast_spread"] - opp["kast_spread_opp"]
    opp["adr_diff"] = opp["avg_adr"] - opp["avg_adr_opp"]
    opp["max_adr_diff"] = opp["max_adr"] - opp["max_adr_opp"]
    opp["adr_spread_diff"] = opp["adr_spread"] - opp["adr_spread_opp"]
    opp["fk_fd_diff"] = opp["team_fk_fd_diff"]
    opp["hs_diff"] = opp["avg_hs_pct"] - opp["avg_hs_pct_opp"]
    opp["multikills_diff"] = opp["team_multikills"] - opp["team_multikills_opp"]
    opp["clutches_diff"] = opp["team_clutches"] - opp["team_clutches_opp"]
    opp["is_playoffs"] = opp["event_stage"].str.contains("Playoff", case=False, na=False).astype(int)
    return opp


def eval_cv(df: pd.DataFrame, features: list[str], C: float = 1.0) -> tuple[float, float, float, float]:
    X = df[features].to_numpy()
    y = df["won_map"].to_numpy()
    groups = df["match_id"].to_numpy()
    # The split moves the score a few points with only 34 matches, so average 60 different splits
    matches = np.unique(groups)
    accs, aucs = [], []
    for seed in range(60):
        order = np.random.default_rng(seed).permutation(matches)
        fold_of = {m: i % 5 for i, m in enumerate(order)}
        fold = np.array([fold_of[g] for g in groups])
        probs = np.zeros(len(y))
        for k in range(5):
            pipe = make_pipeline(StandardScaler(), LogisticRegression(C=C, max_iter=1000))
            pipe.fit(X[fold != k], y[fold != k])
            probs[fold == k] = pipe.predict_proba(X[fold == k])[:, 1]
        accs.append(accuracy_score(y, probs > 0.5))
        aucs.append(roc_auc_score(y, probs))
    return float(np.mean(accs)), float(np.mean(aucs)), min(accs), max(accs)


def main() -> None:
    raw = pd.read_csv(TEAM_MAPS_PATH)
    df = add_differentials(raw)
    print(f"Loaded {len(df)} team-map rows across {df['match_id'].nunique()} matches ({len(df)//2} maps).\n")

    models = {
        "A. Pre-match skill only (seed + LOMO rating)": ["seed_diff", "prior_rating_diff"],
        "B. Opening duels only (FK-FD diff)": ["fk_fd_diff"],
        "C. Firepower & heroics (ADR, max ADR, 2K+, clutches, HS%)": [
            "adr_diff", "max_adr_diff", "multikills_diff", "clutches_diff", "hs_diff"
        ],
        "D. Team trading structure (avg KAST, min KAST floor, spread)": [
            "kast_diff", "min_kast_diff", "kast_spread_diff"
        ],
        "E. Full controlled model (Skill + Duels + Heroics + Structure)": [
            "seed_diff", "prior_rating_diff",
            "fk_fd_diff", "adr_diff", "max_adr_diff",
            "multikills_diff", "clutches_diff", "hs_diff",
            "kast_diff", "min_kast_diff",
        ],
    }

    print("=== 5-Fold Match-Grouped CV, average of 60 splits ===")
    cv_rows = []
    for name, feats in models.items():
        acc, auc, low, high = eval_cv(df, feats)
        print(f"{name:62s} | Acc: {acc*100:5.1f}% (range {low*100:.1f} to {high*100:.1f}) | AUC: {auc:.3f}")
        cv_rows.append({"model": name, "cv_accuracy_pct": round(acc * 100, 1), "cv_low_pct": round(low * 100, 1), "cv_high_pct": round(high * 100, 1), "cv_roc_auc": round(auc, 3)})

    # Fit standardized Full Controlled Model on all 88 maps (176 symmetric rows)
    full_feats = models["E. Full controlled model (Skill + Duels + Heroics + Structure)"]
    pipe = make_pipeline(StandardScaler(), LogisticRegression(C=0.5, max_iter=1000))
    pipe.fit(df[full_feats].to_numpy(), df["won_map"].to_numpy())
    coefs = pipe.named_steps["logisticregression"].coef_[0]

    # Also fit on Close Maps (round_margin <= 4) and Playoffs only
    close_df = df[df["round_margin"] <= 4]
    playoff_df = df[df["is_playoffs"] == 1]

    pipe_close = make_pipeline(StandardScaler(), LogisticRegression(C=0.5, max_iter=1000))
    pipe_close.fit(close_df[full_feats].to_numpy(), close_df["won_map"].to_numpy())
    coefs_close = pipe_close.named_steps["logisticregression"].coef_[0]

    labels = {
        "kast_diff": "Team KAST (trading & survival)",
        "adr_diff": "Team ADR (avg damage)",
        "fk_fd_diff": "Opening duels (FK-FD)",
        "clutches_diff": "Clutches won (1vX)",
        "min_kast_diff": "Weakest-link floor (min KAST)",
        "multikills_diff": "Multi-kills (2K-5K)",
        "max_adr_diff": "Star ceiling (max ADR)",
        "hs_diff": "Headshot %",
        "prior_rating_diff": "Team strength (other-map rating)",
        "seed_diff": "Pre-tournament seed pool",
    }

    weights = pd.DataFrame({
        "feature": full_feats,
        "label": [labels[f] for f in full_feats],
        "std_coef_all": np.round(coefs, 3),
        "std_coef_close_maps": np.round(coefs_close, 3),
    }).sort_values("std_coef_all", ascending=False)

    print("\n=== Standardized Log-Odds Weights (per 1 SD, Full Controlled Model) ===")
    print(weights.to_string(index=False))

    print(f"\n=== Slice Check: Close Maps (margin <= 4, n={len(close_df)//2} maps) vs. Playoffs (n={len(playoff_df)//2} maps) ===")
    for slice_name, sdf in [("All maps (88)", df), (f"Close maps <=4 ({len(close_df)//2})", close_df), (f"Playoffs ({len(playoff_df)//2})", playoff_df)]:
        w = sdf[sdf["won_map"] == 1]
        l = sdf[sdf["won_map"] == 0]
        print(
            f"{slice_name:22s} | KAST: {w['avg_kast'].mean():.1f} vs {l['avg_kast'].mean():.1f} "
            f"| MinKAST: {w['min_kast'].mean():.1f} vs {l['min_kast'].mean():.1f} "
            f"| ADR: {w['avg_adr'].mean():.1f} vs {l['avg_adr'].mean():.1f} "
            f"| FK-FD: {w['team_fk_fd_diff'].mean():+.2f} "
            f"| Clutches: {w['team_clutches'].mean():.2f} vs {l['team_clutches'].mean():.2f}"
        )

    weights.to_csv(DATA_DIR / "model_weights.csv", index=False)
    pd.DataFrame(cv_rows).to_csv(DATA_DIR / "model_cv.csv", index=False)
    print(f"\nSaved {DATA_DIR / 'model_weights.csv'} and {DATA_DIR / 'model_cv.csv'}.")


if __name__ == "__main__":
    main()
