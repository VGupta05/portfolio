"""Compute season/update lift and half-life for GTA V, CS:GO, and Rocket League."""
import pathlib
import numpy as np
import pandas as pd

raw = pathlib.Path("../../../data-raw/PlayerCountHistoryPart1")
out = pathlib.Path("data")

games = {
    "gta_v": (271590, "GTA V"),
    "csgo": (730, "CS:GO"),
    "rocket_league": (252950, "Rocket League"),
}

# Roll 5-min readings to daily avg/peak and drop collector-outage days (<200 of 288 obs)
frames = []
for key, (appid, label) in games.items():
    df = pd.read_csv(raw / f"{appid}.csv")
    df["Time"] = pd.to_datetime(df["Time"])
    df["day"] = df["Time"].dt.floor("D")
    daily = df.groupby("day")["Playercount"].agg(obs="count", avg="mean", peak="max").reset_index()
    daily = daily[daily["obs"] >= 200].copy()
    daily["game"] = key
    daily["label"] = label
    daily["avg"] = daily["avg"].round(0).astype(int)
    daily["peak"] = daily["peak"].round(0).astype(int)
    frames.append(daily)

all_daily = pd.concat(frames, ignore_index=True)
all_daily.to_csv(out / "games_daily.csv", index=False)

events = [
    ("gta_v", "Southern SA Super Sport Series", "2018-03-20", "DLC"),
    ("gta_v", "After Hours", "2018-07-24", "DLC"),
    ("gta_v", "Arena War", "2018-12-11", "DLC"),
    ("gta_v", "Diamond Casino & Resort", "2019-07-23", "DLC"),
    ("gta_v", "Diamond Casino Heist", "2019-12-12", "DLC"),
    ("csgo", "Danger Zone + Free-to-Play", "2018-12-06", "F2P + Mode"),
    ("csgo", "Operation Shattered Web", "2019-11-18", "Operation"),
    ("rocket_league", "Rocket Pass 1", "2018-09-05", "Pass"),
    ("rocket_league", "Rocket Pass 2", "2018-12-10", "Pass"),
    ("rocket_league", "Rocket Pass 3", "2019-04-17", "Pass"),
    ("rocket_league", "Rocket Pass 4", "2019-08-28", "Pass"),
    ("rocket_league", "Rocket Pass 5", "2019-12-04", "Pass"),
    ("rocket_league", "Rocket Pass 6", "2020-03-25", "Pass"),
]

rows = []
for game, name, date_str, kind in events:
    dt = pd.Timestamp(date_str)
    g = all_daily[all_daily["game"] == game].set_index("day").sort_index()
    base = g.loc[dt - pd.Timedelta(days=29) : dt - pd.Timedelta(days=2), "avg"].mean()
    w1 = g.loc[dt : dt + pd.Timedelta(days=6)]
    w1_avg, peak_avg = w1["avg"].mean(), w1["avg"].max()

    def lift(a, b):
        sub = g.loc[dt + pd.Timedelta(days=a) : dt + pd.Timedelta(days=b), "avg"]
        return np.nan if len(sub) < 3 else (sub.mean() - base) / base * 100

    # Half-life: days from launch until, after the peak day, the 3-day rolling avg is halfway back to baseline
    half_day = np.nan
    post = g.loc[dt : dt + pd.Timedelta(days=90), "avg"].rolling(3, min_periods=1).mean()
    mid = base + 0.5 * (peak_avg - base)
    after_peak = post.loc[post.index > w1["avg"].idxmax()]
    below = after_peak[after_peak <= mid]
    if len(below) > 0:
        half_day = (below.index[0] - dt).days

    rows.append({
        "game": game,
        "event": name,
        "launch_date": date_str,
        "type": kind,
        "baseline_avg": round(base),
        "week1_avg": round(w1_avg),
        "peak_day_avg": round(peak_avg),
        "peak_lift_pct": round((peak_avg - base) / base * 100, 1),
        "week1_lift_pct": round((w1_avg - base) / base * 100, 1),
        "week2_lift_pct": round(lift(7, 13), 1),
        "day30_lift_pct": round(lift(28, 34), 1),
        "day60_lift_pct": round(lift(56, 62), 1),
        "half_life_days": "" if np.isnan(half_day) else int(half_day),
    })

res = pd.DataFrame(rows)
res.to_csv(out / "season_bumps.csv", index=False)
print(res[["game", "event", "launch_date", "peak_lift_pct", "week1_lift_pct", "day30_lift_pct", "day60_lift_pct", "half_life_days"]].to_string(index=False))

# Weekly index (Jan 2018 4-week avg = 100) for site chart
all_daily["week"] = all_daily["day"].dt.to_period("W").dt.start_time.dt.strftime("%Y-%m-%d")
wk = all_daily.groupby(["week", "game"])["avg"].mean().unstack().loc["2017-12-18":"2020-08-03"].copy()
base_idx = wk.loc["2018-01-01":"2018-01-22"].mean()
for col in ["gta_v", "csgo", "rocket_league"]:
    wk[f"{col}_idx"] = (wk[col] / base_idx[col] * 100).round(1)
wk.reset_index()[["week", "gta_v_idx", "csgo_idx", "rocket_league_idx"]].rename(columns={"week": "period"}).to_csv(out / "games_chart.csv", index=False)
print(f"\nSaved {len(all_daily)} daily rows and {len(wk)} weekly chart rows.")
