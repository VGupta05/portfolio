# Did the lag change after 2020? Same lag correlation, split into two periods.
import numpy as np
import pandas as pd

df = pd.read_csv('data/coffee_chart.csv')
df['dt'] = pd.to_datetime(df['period'] + '-01')
df = df.sort_values('dt').reset_index(drop=True)

# Only compare back-to-back months, since BLS has 5 gaps
gap = (df['dt'].dt.year * 12 + df['dt'].dt.month).diff()
df['bean_pct'] = np.where(gap == 1, df['bean_usd_lb'].pct_change(), np.nan)
df['retail_pct'] = np.where(gap == 1, df['retail_usd_lb'].pct_change(), np.nan)

for label, lo, hi in [('1992-2019', '1992-01-01', '2019-12-31'), ('2020-2026', '2020-01-01', '2026-12-31')]:
    print(label)
    for k in range(9):
        beans = df[['dt', 'bean_pct']].copy()
        beans['dt'] = beans['dt'] + pd.DateOffset(months=k)
        m = df[(df['dt'] >= lo) & (df['dt'] <= hi)][['dt', 'retail_pct']].merge(beans, on='dt').dropna()
        print(f'  lag {k}: r = {m["retail_pct"].corr(m["bean_pct"]):.3f}, n = {len(m)}')
