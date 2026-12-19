import pandas as pd

df = pd.read_csv("data/coffee_chart.csv")
df["month"] = pd.PeriodIndex(df["period"], freq="M")
df = df.sort_values("month")

# Reindex to every calendar month so missing retail months stay NaN
months = pd.period_range(df["month"].min(), df["month"].max(), freq="M")
s = df.set_index("month").reindex(months)

bean_pct = s["bean_usd_lb"].pct_change(fill_method=None)
retail_pct = s["retail_usd_lb"].pct_change(fill_method=None)

lag = 2
paired = pd.DataFrame({
    "retail_pct": retail_pct,
    "bean_pct_lag": bean_pct.shift(lag),
}).dropna()

corr = paired["retail_pct"].corr(paired["bean_pct_lag"])
print(f"Lag {lag} months (chart CSV): r = {corr:.3f}, n = {len(paired)}")
print("DuckDB (unrounded table):   r = 0.331, n = 363")
