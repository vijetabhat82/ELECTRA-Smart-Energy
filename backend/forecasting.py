"""ELECTRA forecasting engine using Module 4's least-squares linear fit.

Syllabus concept: Principles of least squares, curve fitting y = a + bx.
X is the number of calendar days since the first uploaded reading; Y is
observed electricity consumption in kWh.
"""

import numpy as np
import pandas as pd


def _fit_line(x, y):
    """Return intercept and slope using the ordinary least-squares formulas."""
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    if len(x) < 2 or len(y) != len(x):
        raise ValueError("At least two valid daily records are required for least squares.")
    sum_x = float(np.sum(x))
    sum_y = float(np.sum(y))
    sum_x2 = float(np.sum(x ** 2))
    sum_xy = float(np.sum(x * y))
    denominator = len(x) * sum_x2 - sum_x ** 2
    if abs(denominator) < 1e-12:
        raise ValueError("Least-squares calculation needs at least two different dates.")
    b = (len(x) * sum_xy - sum_x * sum_y) / denominator
    a = (sum_y - b * sum_x) / len(x)
    return float(a), float(b)


def prepare_data(df):
    data = df.copy()
    data["date"] = pd.to_datetime(data["date"], errors="coerce")
    data["consumption"] = pd.to_numeric(data["consumption"], errors="coerce")
    data = data.dropna(subset=["date", "consumption"])
    if data.empty:
        raise ValueError("No valid electricity records are available.")
    if (data["consumption"] < 0).any():
        raise ValueError("Consumption cannot be negative.")
    data = (data.groupby("date", as_index=False)["consumption"].sum()
            .sort_values("date").reset_index(drop=True))
    if len(data) < 2:
        raise ValueError("At least two different daily records are required for least squares.")
    if data["date"].nunique() < 2:
        raise ValueError("At least two different dates are required for least squares.")
    return data


def forecast_consumption(df, horizon=30):
    """Fit y=a+bx to all uploaded records and extrapolate 7 or 30 days."""
    if horizon not in (7, 30):
        raise ValueError("Forecast horizon must be 7 or 30 days.")

    data = prepare_data(df)
    first_date = data["date"].min()
    last_date = data["date"].max()
    # Use elapsed calendar days, so missing dates do not distort the time axis.
    x = (data["date"] - first_date).dt.days.to_numpy(dtype=float)
    y = data["consumption"].to_numpy(dtype=float)

    intercept, slope = _fit_line(x, y)
    fitted = intercept + slope * x
    residuals = y - fitted
    sse = float(np.sum(residuals ** 2))
    sst = float(np.sum((y - np.mean(y)) ** 2))
    r_squared = float(1 - sse / sst) if sst > 0 else 1.0

    # Chronological holdout evaluation where possible. This evaluates the
    # linear trend on later observations without fitting those observations.
    if len(data) >= 5:
        split = max(2, int(len(data) * 0.8))
        split = min(split, len(data) - 1)
        val_a, val_b = _fit_line(x[:split], y[:split])
        validation_predictions = val_a + val_b * x[split:]
        validation_errors = y[split:] - validation_predictions
        mae = float(np.mean(np.abs(validation_errors)))
        rmse = float(np.sqrt(np.mean(validation_errors ** 2)))
        evaluation_note = f"Chronological holdout: first {split} records fit, remaining {len(data) - split} evaluated."
    else:
        mae = float(np.mean(np.abs(residuals)))
        rmse = float(np.sqrt(np.mean(residuals ** 2)))
        evaluation_note = "In-sample fit metrics; upload more records for a chronological holdout evaluation."

    predictions = []
    for step in range(1, horizon + 1):
        future_date = last_date + pd.Timedelta(days=step)
        future_x = float((future_date - first_date).days)
        predicted = max(0.0, float(intercept + slope * future_x))
        predictions.append({
            "date": future_date.strftime("%Y-%m-%d"),
            "predicted_consumption": round(predicted, 2)
        })

    return {
        "forecast_days": horizon,
        "daily_predictions": predictions,
        "total_predicted_consumption": round(sum(p["predicted_consumption"] for p in predictions), 2),
        "model": "Least Squares Linear Regression",
        "method": "Principle of Least Squares — y = a + bx",
        "equation": f"y = {intercept:.6g} + ({slope:.6g})x",
        "intercept": intercept,
        "slope": slope,
        "x_definition": f"Calendar days since {first_date.strftime('%Y-%m-%d')} (first record = 0)",
        "evaluation": {
            "MAE": round(mae, 3),
            "RMSE": round(rmse, 3),
            "R_squared": round(r_squared, 4),
            "note": evaluation_note
        }
    }
