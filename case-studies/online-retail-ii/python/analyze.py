"""
CS-03: Online Retail II (UCI, 2009-2011)
Statistical cross-check on customer revenue concentration, repeat vs. one-off
order value, cancellation drag by segment, and cohort retention.
"""
from pathlib import Path
import numpy as np
import pandas as pd
from scipy import stats

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

monthly = pd.read_csv(DATA_DIR / "monthly_revenue.csv")
customers = pd.read_csv(DATA_DIR / "customers.csv")
cohorts = pd.read_csv(DATA_DIR / "cohort_retention.csv")

# 1. Cross-check segment revenue shares and AOV
customers["aov"] = customers["net_gbp"] / customers["purchase_orders"]
customers["cancel_rate_pct"] = np.where(
    customers["gross_gbp"] > 0,
    100.0 * customers["cancel_gbp"] / customers["gross_gbp"],
    0.0,
)

seg_order = ["Power (5+ orders)", "Repeat (2-4 orders)", "One-off (1 order)"]
total_net = customers["net_gbp"].sum()
total_cust = len(customers)

print("=== SEGMENT BREAKDOWN (n = {:,} customers) ===".format(total_cust))
for seg in seg_order:
    sub = customers[customers["segment"] == seg]
    net = sub["net_gbp"].sum()
    gross = sub["gross_gbp"].sum()
    cancel = sub["cancel_gbp"].sum()
    aov = net / sub["purchase_orders"].sum()
    med_aov = sub["aov"].median()
    cancel_pct = 100.0 * cancel / gross if gross > 0 else 0.0
    print(
        f"{seg:20s} | n={len(sub):4d} ({100*len(sub)/total_cust:4.1f}%) | "
        f"net=£{net:12,.2f} ({100*net/total_net:4.1f}%) | "
        f"AOV=£{aov:6.2f} (med £{med_aov:6.2f}) | cancel={cancel_pct:4.2f}%"
    )

# 2. Mann-Whitney U test: Power vs. One-off AOV (right-skewed distributions)
power_aov = customers.loc[customers["segment"] == "Power (5+ orders)", "aov"]
oneoff_aov = customers.loc[customers["segment"] == "One-off (1 order)", "aov"]
u_stat, p_val = stats.mannwhitneyu(power_aov, oneoff_aov, alternative="two-sided")
print(f"\nMann-Whitney U (Power vs. One-off AOV): U={u_stat:,.0f}, p={p_val:.4e}")
print(f"  Power median AOV: £{power_aov.median():.2f} vs. One-off median AOV: £{oneoff_aov.median():.2f}")

# 3. Gini coefficient + Pareto concentration on net-positive customers
pos = customers[customers["net_gbp"] > 0].sort_values("net_gbp", ascending=True)
vals = pos["net_gbp"].to_numpy()
n = len(vals)
gini = (2 * np.sum(np.arange(1, n + 1) * vals) / (n * np.sum(vals))) - (n + 1) / n
desc = np.sort(vals)[::-1]
top1 = 100.0 * desc[: max(1, int(np.floor(0.01 * n)))].sum() / desc.sum()
top5 = 100.0 * desc[: max(1, int(np.floor(0.05 * n)))].sum() / desc.sum()
top10 = 100.0 * desc[: max(1, int(np.floor(0.10 * n)))].sum() / desc.sum()
print(f"\n=== CONCENTRATION (n = {n:,} net-positive customers) ===")
print(f"Gini coefficient: {gini:.3f}")
print(f"Top 1%: {top1:.1f}% | Top 5%: {top5:.1f}% | Top 10%: {top10:.1f}%")

# 4. Year-2 monthly returning share & Q4 seasonality (Sep-Nov vs. Jan-Aug)
monthly["m_num"] = monthly["month"].str.slice(5, 7).astype(int)
y2 = monthly[monthly["month"] >= "2011-01"]
print(f"\n=== YEAR 2 MONTHLY RETURNING SHARE (Jan-Nov 2011) ===")
print(f"Mean returning share: {y2['returning_rev_pct'].mean():.1f}% (min {y2['returning_rev_pct'].min():.1f}%, max {y2['returning_rev_pct'].max():.1f}%)")

q4_peak = monthly[monthly["m_num"].isin([9, 10, 11])]["net_gbp"].mean()
off_peak = monthly[monthly["m_num"].isin([1, 2, 3, 4, 5, 6, 7, 8])]["net_gbp"].mean()
print(f"Sep-Nov avg monthly net: £{q4_peak:,.0f} vs. Jan-Aug avg: £{off_peak:,.0f} ({q4_peak/off_peak:.2f}x lift)")

# How much of the 2011 Sep-Nov jump came from returning buyers
fall = y2[y2['m_num'].isin([9, 10, 11])]
rest = y2[y2['m_num'] <= 8]
up_ret = fall['returning_buyer_gbp'].mean() - rest['returning_buyer_gbp'].mean()
up_new = fall['new_buyer_gbp'].mean() - rest['new_buyer_gbp'].mean()
print(f'2011 Sep-Nov jump from returning buyers: {100 * up_ret / (up_ret + up_new):.1f}%')
print(f'2011 first-time buyers by month: {y2["new_buyer_gbp"].min():,.0f} to {y2["new_buyer_gbp"].max():,.0f}')

# The window is only 2 years, so check buyers first seen Jun 2010 or later
late = customers[customers['first_month'] >= '2010-06-01']
one = late[late['segment'] == 'One-off (1 order)']
print(f'Buyers first seen Jun 2010+: one-off = {100 * len(one) / len(late):.1f}% of accounts, {100 * one["net_gbp"].sum() / late["net_gbp"].sum():.1f}% of net')

# 5. Average cohort retention, months 1 to 12
print("\n=== COHORT RETENTION (avg across eligible monthly cohorts) ===")
for m in range(1, 13):
    sub = cohorts[cohorts["months_since"] == m]
    print(f"  Month +{m:2d}: {sub['retention_pct'].mean():4.1f}% avg (median {sub['retention_pct'].median():4.1f}%, n={len(sub)} cohorts)")
