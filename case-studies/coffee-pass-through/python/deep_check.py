"""Deeper checks on coffee pass-through (data/coffee_chart.csv).

1. Two-sample Welch t-test on retail % moves 2 months after bean hikes vs. drops.
2. Pre-2020 (1992-2019) vs. post-2020 (2020-2026) lag correlation comparison.
"""
import math
import numpy as np
import pandas as pd

df = pd.read_csv("data/coffee_chart.csv")
df["dt"] = pd.to_datetime(df["period"] + "-01")
df = df.sort_values("dt").reset_index(drop=True)

# Guard against the 5 missing BLS months so changes only compare consecutive months
df["prev_dt"] = df["dt"].shift(1)
df["gap"] = (df["dt"].dt.year - df["prev_dt"].dt.year) * 12 + (df["dt"].dt.month - df["prev_dt"].dt.month)
df["bean_pct"] = np.where(df["gap"] == 1, df["bean_usd_lb"].pct_change(), np.nan)
df["retail_pct"] = np.where(df["gap"] == 1, df["retail_usd_lb"].pct_change(), np.nan)

# 1. Asymmetry significance test at 2-month calendar lag
lag2 = df[["dt", "bean_pct"]].copy()
lag2["dt"] = lag2["dt"] + pd.DateOffset(months=2)
m = df[["dt", "retail_pct"]].merge(lag2, on="dt", how="inner").dropna()
m = m[m["bean_pct"] != 0].copy()

up = m.loc[m["bean_pct"] > 0, "retail_pct"].to_numpy() * 100
dn = m.loc[m["bean_pct"] < 0, "retail_pct"].to_numpy() * 100
b_up = m.loc[m["bean_pct"] > 0, "bean_pct"].mean() * 100
b_dn = m.loc[m["bean_pct"] < 0, "bean_pct"].mean() * 100

diff = up.mean() - dn.mean()
se = math.sqrt(up.var(ddof=1) / len(up) + dn.var(ddof=1) / len(dn))
t_stat = diff / se
p_val = math.erfc(abs(t_stat) / math.sqrt(2))

print("Asymmetry test (lag 2, coffee_chart.csv):")
print(f"  Up   (n={len(up)}): mean retail {up.mean():+.3f}% (per 1% bean: {up.mean() / b_up:.3f}%)")
print(f"  Down (n={len(dn)}): mean retail {dn.mean():+.3f}% (per 1% bean: {dn.mean() / b_dn:.3f}%)")
print(f"  Diff = {diff:+.3f} pp | t = {t_stat:.2f} | p = {p_val:.2e}")

# 2. Regime split: 1992-2019 vs. 2020-2026 across lags 0..6
print("\nRegime split (peak lag, 0..6 months):")
for label, lo, hi in [("1992-2019", "1992-01-01", "2019-12-31"), ("2020-2026", "2020-01-01", "2026-12-31")]:
    corrs = {}
    for k in range(7):
        lk = df[["dt", "bean_pct"]].copy()
        lk["dt"] = lk["dt"] + pd.DateOffset(months=k)
        mk = df[(df["dt"] >= lo) & (df["dt"] <= hi)][["dt", "retail_pct"]].merge(lk, on="dt").dropna()
        corrs[k] = mk["retail_pct"].corr(mk["bean_pct"])
    best_k = max(corrs, key=corrs.get)
    print(f"  {label}: peak lag {best_k} mo (r = {corrs[best_k]:.3f})")
