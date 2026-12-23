# Do shelf prices follow bean hikes and bean drops at the same speed?
# One model with every month from 0 to 12, hikes and drops kept separate.
# Adding up the monthly effects gives the share of a bean move on the shelf by then.
import numpy as np
import pandas as pd
import statsmodels.api as sm

RAW = '../../../data-raw/'
months = pd.date_range('1992-01-01', '2026-11-01', freq='MS')


def load(name):
    df = pd.read_csv(RAW + name, parse_dates=[0], index_col=0)
    return pd.to_numeric(df.iloc[:, 0], errors='coerce').reindex(months)


# Log changes, blank wherever a retail month is missing
bean = np.log(load('arabica.csv')).diff()
shelf = np.log(load('retail_coffee.csv')).diff()


def fit(last_lag, start=None, end=None):
    lags = range(last_lag + 1)
    up = {f'up{k}': bean.clip(lower=0).shift(k) for k in lags}
    down = {f'down{k}': bean.clip(upper=0).shift(k) for k in lags}
    df = pd.DataFrame({'shelf': shelf, **up, **down}).dropna().loc[start:end]
    # The constant soaks up normal price creep. HAC errors allow for months that move together.
    return sm.OLS(df['shelf'], sm.add_constant(df.drop(columns='shelf'))).fit(
        cov_type='HAC', cov_kwds={'maxlags': 12})


def by_month(model, h):
    names = list(model.params.index)
    pick = np.zeros((3, len(names)))
    for k in range(h + 1):
        pick[0, names.index(f'up{k}')] = 1
        pick[1, names.index(f'down{k}')] = 1
    pick[2] = pick[0] - pick[1]
    return model.t_test(pick)


main = fit(12)
print(f'All years, n = {int(main.nobs)} months')
rows = []
for h in (1, 2, 3, 4, 6, 9, 12):
    t = by_month(main, h)
    ci = t.conf_int() * 100
    rows.append({
        'months_after': h,
        'hike_pct': round(t.effect[0] * 100), 'hike_low': round(ci[0][0]), 'hike_high': round(ci[0][1]),
        'drop_pct': round(t.effect[1] * 100), 'drop_low': round(ci[1][0]), 'drop_high': round(ci[1][1]),
        'gap_p': round(float(t.pvalue[2]), 3),
    })
out = pd.DataFrame(rows)
out.to_csv('data/up_down.csv', index=False)
print(out.to_string(index=False))

print()
print('Gap at month 2 in other cuts of the data')
for label, model in [('1992-2019', fit(12, None, '2019-12-31')),
                     ('1998-2020', fit(12, '1998-01-01', '2020-12-31')),
                     ('2020-2026', fit(9, '2020-01-01', None))]:
    t = by_month(model, 2)
    print(f'{label}: hike {t.effect[0] * 100:.0f}%, drop {t.effect[1] * 100:.0f}%, p = {float(t.pvalue[2]):.3f}, n = {int(model.nobs)}')
