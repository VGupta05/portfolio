"""2019 Overwatch League — Statistical Analysis & Tableau Exports.

Verifies:
  1. Time-bank dominance across all 2019 decisive maps (exact binomial + 95% Wilson CI
     and logistic regression win-probability curve by time-bank margin).
  2. 2-2-2 Role Lock shift (GOATS Stages 1-3 vs. Role Lock Stage 4 + Post-Season,
     Welch t-test on winner time bank and chi-square on draw rate).
  3. San Francisco Shock's 2019 Post-Season run (exact consecutive map win streak)
     and Shock vs. Titans time-bank gap after Role Lock.
"""
from pathlib import Path
import numpy as np
import pandas as pd
from scipy import stats
from sklearn.linear_model import LogisticRegression

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


def wilson_ci(k: int, n: int, z: float = 1.96) -> tuple[float, float]:
    p = k / n
    denom = 1 + z**2 / n
    center = (p + z**2 / (2 * n)) / denom
    half = z * np.sqrt((p * (1 - p) + z**2 / (4 * n)) / n) / denom
    return round((center - half) * 100, 1), round((center + half) * 100, 1)


def main() -> None:
    df = pd.read_csv(DATA_DIR / "maps_2019.csv")
    dec = df[df["is_draw"] == 0].copy()

    # 1. Time-bank dominance (decisive maps where time banks differ and at least one > 0)
    tb = dec[(dec["winner_time_banked"] != dec["loser_time_banked"]) & ((dec["winner_time_banked"] > 0) | (dec["loser_time_banked"] > 0))].copy()
    n_tb = len(tb)
    k_tb = int((tb["winner_time_banked"] > tb["loser_time_banked"]).sum())
    lo, hi = wilson_ci(k_tb, n_tb)
    p_tb = stats.binomtest(k_tb, n_tb, p=0.5).pvalue
    print(f"=== 1. Time Bank Dominance (n={n_tb} maps) ===")
    print(f"Higher time bank won: {k_tb}/{n_tb} ({k_tb/n_tb*100:.1f}%), 95% Wilson CI [{lo}%, {hi}%], p = {p_tb:.2e}")

    # Build symmetric team-map view for logistic regression & time-bank edge buckets
    w_rows = pd.DataFrame({
        "won_map": 1,
        "bank_diff": tb["winner_time_banked"] - tb["loser_time_banked"],
    })
    l_rows = pd.DataFrame({
        "won_map": 0,
        "bank_diff": tb["loser_time_banked"] - tb["winner_time_banked"],
    })
    sym = pd.concat([w_rows, l_rows], ignore_index=True)

    lr = LogisticRegression()
    lr.fit(sym[["bank_diff"]], sym["won_map"])
    for sec in [30, 60, 120]:
        prob = lr.predict_proba(pd.DataFrame({"bank_diff": [sec]}))[0, 1] * 100
        print(f"  Predicted win prob at +{sec:3d}s time-bank edge: {prob:.1f}%")

    # Export clean bucket table for Tableau Sheet 2
    bins = [-1000, -120, -60, -1, 1, 60, 120, 1000]
    labels = ["Behind >2m", "Behind 1-2m", "Behind <1m", "Tied", "Ahead <1m", "Ahead 1-2m", "Ahead >2m"]
    sym["bucket"] = pd.cut(sym["bank_diff"], bins=bins, labels=labels)
    b_df = (
        sym[sym["bucket"] != "Tied"]
        .groupby("bucket", observed=True)["won_map"]
        .agg(team_maps="count", wins="sum", win_rate_pct=lambda s: round(s.mean() * 100, 1))
        .reset_index()
    )
    b_df["bucket_order"] = range(1, len(b_df) + 1)
    b_df.to_csv(DATA_DIR / "timebank_buckets.csv", index=False)
    print("\nTime-bank buckets saved to data/timebank_buckets.csv:")
    print(b_df.to_string(index=False))

    # 2. 2-2-2 Role Lock shift (GOATS vs. Role Lock)
    goats = dec[dec["meta_era"] == "GOATS (Stages 1-3)"]
    rl = dec[dec["meta_era"] == "Role Lock (2-2-2)"]
    t_stat, p_val = stats.ttest_ind(goats["winner_time_banked"], rl["winner_time_banked"], equal_var=False)
    ct_draw = pd.crosstab(df["meta_era"], df["is_draw"])
    _, p_draw, _, _ = stats.chi2_contingency(ct_draw)
    g_draw = df[df["meta_era"] == "GOATS (Stages 1-3)"]["is_draw"].mean() * 100
    r_draw = df[df["meta_era"] == "Role Lock (2-2-2)"]["is_draw"].mean() * 100
    print(f"\n=== 2. 2-2-2 Role Lock Shift ===")
    print(f"Winner avg time bank: GOATS {goats['winner_time_banked'].mean():.1f}s vs Role Lock {rl['winner_time_banked'].mean():.1f}s (Welch t={t_stat:.2f}, p={p_val:.4f})")
    print(f"Draw rate: GOATS {g_draw:.1f}% vs Role Lock {r_draw:.1f}% (chi2 p={p_draw:.4f})")

    # 3. Shock's 2019 Post-Season map streak + Grand Finals breakdown
    ps = df[df["stage"] == "Overwatch League 2019 Post-Season"].sort_values(["match_id", "game_number"])
    shock_ps = ps[(ps["team_one"] == "San Francisco Shock") | (ps["team_two"] == "San Francisco Shock")].copy()
    shock_ps["shock_won"] = (shock_ps["map_winner"] == "San Francisco Shock").astype(int)
    # Count trailing win streak at end of playoffs
    streak = 0
    for w in reversed(shock_ps["shock_won"].tolist()):
        if w == 1:
            streak += 1
        else:
            break
    print(f"\n=== 3. SF Shock 2019 Post-Season Run ===")
    print(f"Post-Season maps: {int(shock_ps['shock_won'].sum())}-{len(shock_ps) - int(shock_ps['shock_won'].sum())} ({shock_ps['shock_won'].mean()*100:.1f}%), ending on a {streak}-map win streak!")

    gf = ps[ps["match_id"] == 30157]
    print("\nGrand Finals (match_id 30157, SF Shock vs Vancouver Titans):")
    print(gf[["game_number", "map_name", "map_winner", "winner_score", "loser_score", "winner_time_banked", "loser_time_banked"]].to_string(index=False))


if __name__ == "__main__":
    main()
