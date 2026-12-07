# ELECTRA – Module 4 Statistics Upgrade

This version adds a first working **Statistical Intelligence Laboratory** based on
Module 4 of the mathematics syllabus.

## New feature
- Descriptive statistics: mean, median, sample variance, sample standard deviation, range
- Least-squares linear and quadratic curve fitting
- Exponential and power curve fitting (log-transformed least squares)
- Pearson and Spearman correlation
- Regression equations (Y on X and X on Y)
- Angle between regression lines
- Model comparison using in-sample R², MAE and RMSE
- Actual-versus-linear-fit chart in the web interface

## Data definition
The current dataset schema contains `date` and `consumption`.
For this first version:
- X = sequential observation index (1, 2, ..., n)
- Y = daily electricity consumption in kWh

This means correlation currently measures the relationship between observation order
and consumption. To analyse temperature, occupancy, tariff or other variables, those
columns must be collected and added to the dataset schema later.

## Run on Windows
1. Extract the ZIP.
2. Open the `ELECTRA` folder in VS Code.
3. Open a terminal and activate your existing Python environment, or create a new one:
   `python -m venv .venv`
   `.venv\\Scripts\\activate`
4. Install dependencies:
   `pip install -r backend/requirements.txt`
5. Start the backend from the `ELECTRA` folder:
   `uvicorn backend.main:app --reload --port 8001`
6. Open `frontend/index.html` in your browser (or use VS Code Live Server).

Upload a CSV with `date,consumption` columns in Energy Records, then open Statistics Lab
and click **Run statistical analysis**.

## Important statistical interpretation
- The quadratic model needs at least three valid observations.
- Exponential and power models require positive consumption values.
- Exponential and power fitting use log-transformed least squares; metrics are calculated
  against the original kWh values.
- The best model shown is the highest in-sample R². This is not proof of better future
  prediction. Forecast models should be compared using chronological holdout validation.
- The angle between regression lines is calculated from the two regression line slopes.
