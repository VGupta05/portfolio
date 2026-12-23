"""Placebo test: do update launch weeks beat normal non-update weeks?

Uses data/games_daily.csv. For each game, computes the exact same 7-day lift vs.
prior 28-day baseline on every non-launch day (excluding +/-14 days around real
launches and using pre-March 2020 dates so COVID lockdowns don't skew normal weeks).
"""
import numpy as np
import pandas as pd

daily = pd.read_csv("data/games_daily.csv", parse_dates=["day"])
events = pd.read_csv("data/season_bumps.csv", parse_dates=["launch_date"])

# Cutoff before March 2020 lockdowns distort normal baseline weeks
PRE_COVID = pd.Timestamp("2020-02-29")

rows = []
for game, g_df in daily.groupby("game"):
    g = g_df.set_index("day").sort_index()
    ev = events[events["game"] == game]
    real_dates = ev["launch_date"].tolist()

    # Precompute non-launch placebo pool: every day with full baseline & week-1 window
    # at least 14 days away from any real update launch, before March 2020
    pool_lifts = []
    for dt in g.index:
        if dt > PRE_COVID - pd.Timedelta(days=6):
            continue
        if any(abs((dt - r).days) <= 14 for r in real_dates):
            continue
        base_s = g.loc[dt - pd.Timedelta(days=29) : dt - pd.Timedelta(days=2), "avg"]
        wk_s = g.loc[dt : dt + pd.Timedelta(days=6), "avg"]
        if len(base_s) < 20 or len(wk_s) < 6:
            continue
        pool_lifts.append((wk_s.mean() - base_s.mean()) / base_s.mean() * 100)

    # Same idea for day 60, to see if a lift that lasted is unusual too
    pool60 = []
    for dt in g.index:
        if dt + pd.Timedelta(days=62) > PRE_COVID or any(abs((dt - r).days) <= 14 for r in real_dates):
            continue
        base_s = g.loc[dt - pd.Timedelta(days=29) : dt - pd.Timedelta(days=2), 'avg']
        if len(base_s) < 20:
            continue
        late = g.loc[dt + pd.Timedelta(days=56) : dt + pd.Timedelta(days=62), 'avg'].mean()
        pool60.append((late - base_s.mean()) / base_s.mean() * 100)
    pool60 = np.array(pool60)

    pool = np.array(pool_lifts)
    print(f"\n=== {game} (placebo pool: {len(pool)} non-launch days, median {np.median(pool):+.1f}%, 95th pct {np.percentile(pool, 95):+.1f}%) ===")
    for _, r in ev.iterrows():
        wk_lift = r["week1_lift_pct"]
        p_emp = np.mean(pool >= wk_lift)
        pct_rank = np.mean(pool < wk_lift) * 100
        rows.append({
            "game": game,
            "event": r["event"],
            "launch_date": r["launch_date"].strftime("%Y-%m-%d"),
            "week1_lift_pct": wk_lift,
            "placebo_median": round(float(np.median(pool)), 1),
            "placebo_p95": round(float(np.percentile(pool, 95)), 1),
            "pct_rank": round(float(pct_rank), 1),
            "p_emp": round(float(p_emp), 3),
            "day60_lift_pct": r["day60_lift_pct"],
            "day60_pct_rank": round(float(np.mean(pool60 < r["day60_lift_pct"]) * 100), 1),
        })
        print(f"  {r['event']:30s} | wk1={wk_lift:+5.1f}% | rank={pct_rank:5.1f}% | p={p_emp:.3f}")

res = pd.DataFrame(rows)
res.to_csv("data/placebo_results.csv", index=False)
print(f"\nSaved data/placebo_results.csv ({len(res)} rows)")
print(f"Events beating 95th percentile of normal weeks: {(res['p_emp'] < 0.05).sum()} / {len(res)}")
