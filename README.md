# vardaangupta.com

Personal analytics portfolio for Vardaan Gupta. Built with plain HTML, CSS, and JavaScript and hosted on GitHub Pages.

## Case studies

All analyses use public datasets. Each folder holds the DuckDB SQL queries, Python cross-checks, small aggregated output CSVs, and dashboard files behind the live write-up:

- **[Coffee pass-through](https://vardaangupta.com/case-studies/coffee-pass-through/)** (`case-studies/coffee-pass-through/`): 34 years of FRED arabica bean and US retail coffee prices (DuckDB, Python, Tableau)
- **[Seattle bike demand & weather](https://vardaangupta.com/case-studies/bike-weather/)** (`case-studies/bike-weather/`): 14 years of Fremont Bridge bike counts paired with NOAA Sea-Tac weather (DuckDB, Python, Tableau)
- **[Online retail repeat buyers](https://vardaangupta.com/case-studies/online-retail-ii/)** (`case-studies/online-retail-ii/`): 1.06M UK e-commerce transaction lines from UCI Online Retail II (DuckDB, Python, Power BI)
- **[Game updates & player retention](https://vardaangupta.com/case-studies/game-seasons/)** (`case-studies/game-seasons/`): 13 major updates across GTA V, CS:GO, and Rocket League with placebo checks (DuckDB, Python, Tableau)
- **[VALORANT Champions 2025](https://vardaangupta.com/case-studies/vct-2025/)** (`case-studies/vct-2025/`): 88 pro maps from Paris analyzed with GroupKFold logistic regression and permutation checks (DuckDB, Python, Tableau)

## Local development

```bash
python3 -m http.server 8000
```

Validation scripts live in `tools/` (`check_links.py`, `check_studies.py`). Raw datasets are kept outside the repository.
