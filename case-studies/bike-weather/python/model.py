"""Simple OLS demand model: calendar-only vs. weather vs. weather + 28-day rolling baseline.

Trains on 2013-2024 (excluding partial 2012) and tests on 2025-2026
so every forecast is evaluated strictly out of sample on future days.
"""
import numpy as np
import pandas as pd

df = pd.read_csv("data/bike_weather_daily.csv", parse_dates=["day"])
df = df[df["year"] >= 2013].copy()

# Drop rare rows missing wind/tmin so every model uses the exact same days
df = df.dropna(subset=["prcp_in", "tmax_f", "tmin_f", "snow_in", "wind_mph"]).sort_values("day").reset_index(drop=True)

df["log_prcp"] = np.log1p(df["prcp_in"])
df["is_rain"] = (df["prcp_in"] > 0).astype(float)
df["has_snow"] = (df["snow_in"] > 0).astype(float)
df["is_covid"] = df["year"].isin([2020, 2021]).astype(float)

# Strictly past-only 28-day rolling average (shifted by 1 day so there is no leakage)
df["roll28"] = df["bikes_total"].shift(1).rolling(28, min_periods=14).mean()
df = df.dropna(subset=["roll28"]).reset_index(drop=True)

dow_cols = pd.get_dummies(df["dow"], prefix="dow", drop_first=True, dtype=float)
month_cols = pd.get_dummies(df["month"], prefix="m", drop_first=True, dtype=float)

X_cal = pd.concat([dow_cols, month_cols, df[["is_covid"]]], axis=1)
X_weather = pd.concat([X_cal, df[["log_prcp", "is_rain", "tmax_f", "has_snow", "wind_mph"]]], axis=1)
X_cal_roll = pd.concat([X_cal, df[["roll28"]]], axis=1)
X_weather_roll = pd.concat([X_weather, df[["roll28"]]], axis=1)

train_mask = df["year"] <= 2024
test_mask = df["year"] >= 2025

y_train = df.loc[train_mask, "bikes_total"].to_numpy(dtype=float)
y_test = df.loc[test_mask, "bikes_total"].to_numpy(dtype=float)
test_yr = df.loc[test_mask, "year"].to_numpy()

def fit_and_score(X_df, label):
    Xt = np.column_stack([np.ones(train_mask.sum()), X_df.loc[train_mask].to_numpy(dtype=float)])
    Xe = np.column_stack([np.ones(test_mask.sum()), X_df.loc[test_mask].to_numpy(dtype=float)])
    beta, *_ = np.linalg.lstsq(Xt, y_train, rcond=None)
    pred = np.clip(Xe @ beta, 0, None)
    mae = np.mean(np.abs(y_test - pred))
    r2 = 1 - np.sum((y_test - pred) ** 2) / np.sum((y_test - y_test.mean()) ** 2)
    m25 = np.mean(np.abs(y_test[test_yr == 2025] - pred[test_yr == 2025]))
    m26 = np.mean(np.abs(y_test[test_yr == 2026] - pred[test_yr == 2026]))
    print(f"{label:26s} | MAE={mae:5.0f} | R2={r2:.3f} | 2025={m25:4.0f} | 2026={m26:4.0f}")
    return pred, beta

print(f"Train days (2013-2024): {train_mask.sum()}")
print(f"Test days  (2025-2026): {test_mask.sum()}\n")

pred_cal, _ = fit_and_score(X_cal, "Calendar only")
pred_w, beta_w = fit_and_score(X_weather, "Calendar + weather")
fit_and_score(X_cal_roll, "Calendar + 28-day baseline")
pred_r, _ = fit_and_score(X_weather_roll, "Weather + 28-day baseline")

mae_cal = np.mean(np.abs(y_test - pred_cal))
mae_w = np.mean(np.abs(y_test - pred_w))
print(f"\nError drop from weather: {(mae_cal - mae_w) / mae_cal * 100:.1f}%")

cols = ["intercept"] + list(X_weather.columns)
print("\nWeather effects (bikes/day holding day-of-week & month fixed):")
for name in ["is_rain", "log_prcp", "tmax_f", "has_snow", "wind_mph"]:
    print(f"  {name:10s}: {beta_w[cols.index(name)]:+8.1f}")

# Rain has two terms (any rain, and how much), so add both for an average rainy day
wet = df.loc[train_mask & (df['is_rain'] == 1), 'log_prcp']
rain_day = beta_w[cols.index('is_rain')] + beta_w[cols.index('log_prcp')] * wet.mean()
print(f'  average rainy day, both rain terms together: {rain_day:+.0f}')
for y in (2025, 2026):
    print(f'{y}: actual {y_test[test_yr == y].mean():.0f}/day, predicted {pred_w[test_yr == y].mean():.0f}/day')

# Export monthly actual vs. weather-model prediction for the site chart (2013-2026)
X_all_w = np.column_stack([np.ones(len(df)), X_weather.to_numpy(dtype=float)])
df["pred_weather"] = np.clip(X_all_w @ beta_w, 0, None)
df["period"] = df["day"].dt.strftime("%Y-%m")
monthly = (
    df.groupby("period", as_index=False)[["bikes_total", "pred_weather"]]
    .mean()
    .rename(columns={"bikes_total": "actual", "pred_weather": "forecast"})
)
monthly["actual"] = monthly["actual"].round(0).astype(int)
monthly["forecast"] = monthly["forecast"].round(0).astype(int)
monthly.to_csv("data/bike_chart.csv", index=False)
print(f"\nExported {len(monthly)} monthly rows to data/bike_chart.csv")
