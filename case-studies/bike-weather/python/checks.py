# Extra checks on the bike numbers that go on the page
import pandas as pd

df = pd.read_csv('data/bike_weather_daily.csv', parse_dates=['day'])

# 1. Heavy rain mostly falls in winter, when fewer people ride anyway.
#    So compare heavy days with dry days from the same months.
print('Heavy rain (0.50+ in) vs dry')
for kind in ('weekday', 'weekend'):
    d = df[df['day_type'] == kind]
    heavy, dry = d[d['prcp_in'] >= 0.5], d[d['prcp_in'] == 0]
    dry_by_month = dry.groupby('month')['bikes_total'].mean()
    same_months = heavy['month'].map(dry_by_month).mean()
    avg = heavy['bikes_total'].mean()
    print(f'  {kind}: {avg:.0f} heavy, {dry["bikes_total"].mean():.0f} dry all year ({avg / dry["bikes_total"].mean() - 1:.0%}), '
          f'{same_months:.0f} dry same months ({avg / same_months - 1:.0%})')

# 2. How many days sit behind the hot and cold rain numbers
for label, m in (('under 40F', df['tmax_f'] < 40), ('70 to 84F', df['tmax_f'].between(70, 84.9)), ('85F and up', df['tmax_f'] >= 85)):
    print(f'{label}: {(m & (df["prcp_in"] > 0)).sum()} rainy days, {(m & (df["prcp_in"] == 0)).sum()} dry')

# 3. 2026 stops in November, so compare January to November in every year
print(df[df['month'] <= 11].groupby('year')['bikes_total'].mean().round().loc[2018:].to_string())

# 4. Share of bikes on the east sidewalk. A sudden jump points at the counter.
df['period'] = df['day'].dt.strftime('%Y-%m')
g = df.groupby('period')[['bikes_east', 'bikes_total']].sum()
print((g['bikes_east'] / g['bikes_total'] * 100).round().loc['2025-04':'2026-11'].to_string())
