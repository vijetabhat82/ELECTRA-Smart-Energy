"""
ELECTRA Module 4 Statistical Intelligence Engine
Topics: least squares, curve fitting, correlation, regression lines,
angle between regression lines, and rank correlation.

X is the sequential observation index (1, 2, ..., n).
Y is daily electricity consumption in kWh.
"""

import numpy as np
import pandas as pd


def _metrics(actual, fitted):
    actual = np.asarray(actual, dtype=float)
    fitted = np.asarray(fitted, dtype=float)
    residuals = actual - fitted
    ss_res = float(np.sum(residuals ** 2))
    ss_tot = float(np.sum((actual - np.mean(actual)) ** 2))
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else 1.0
    return {
        "r_squared": float(r2),
        "mae": float(np.mean(np.abs(residuals))),
        "rmse": float(np.sqrt(np.mean(residuals ** 2))),
        "residual_sum_squares": ss_res,
    }


def _pearson(x, y):
    if len(x) < 2 or np.std(x) == 0 or np.std(y) == 0:
        return None
    return float(np.corrcoef(x, y)[0, 1])


def _rankdata(values):
    # Average ranks for ties, without requiring SciPy.
    series = pd.Series(values)
    return series.rank(method="average").to_numpy(dtype=float)


def _fit_polynomial(x, y, degree, name, equation_label):
    if len(x) <= degree:
        return None
    coefficients = np.polyfit(x, y, degree)
    fitted = np.polyval(coefficients, x)
    result = {
        "name": name,
        "equation_type": equation_label,
        "coefficients": [float(c) for c in coefficients],
        "equation": "",
        "fitted_values": [float(v) for v in fitted],
        **_metrics(y, fitted),
    }
    if degree == 1:
        slope, intercept = coefficients
        result["equation"] = f"y = {intercept:.6g} + ({slope:.6g})x"
        result["parameters"] = {
            "intercept_a": float(intercept),
            "slope_b": float(slope),
        }
    else:
        a, b, c = coefficients
        result["equation"] = (
            f"y = {c:.6g} + ({b:.6g})x + ({a:.6g})x²"
        )
        result["parameters"] = {
            "quadratic_a": float(a),
            "linear_b": float(b),
            "intercept_c": float(c),
        }
    return result


def _fit_exponential(x, y):
    if np.any(y <= 0):
        return None
    slope, intercept = np.polyfit(x, np.log(y), 1)
    a = float(np.exp(intercept))
    b = float(slope)
    fitted = a * np.exp(b * x)
    return {
        "name": "Exponential",
        "equation_type": "y = a · e^(bx)",
        "equation": f"y = {a:.6g} · e^({b:.6g}x)",
        "parameters": {"a": a, "b": b},
        "coefficients": [a, b],
        "fitted_values": [float(v) for v in fitted],
        **_metrics(y, fitted),
        "fit_method": "Least squares on log-transformed response",
    }


def _fit_power(x, y):
    if np.any(x <= 0) or np.any(y <= 0):
        return None
    slope, intercept = np.polyfit(np.log(x), np.log(y), 1)
    a = float(np.exp(intercept))
    b = float(slope)
    fitted = a * np.power(x, b)
    return {
        "name": "Power",
        "equation_type": "y = a · x^b",
        "equation": f"y = {a:.6g} · x^({b:.6g})",
        "parameters": {"a": a, "b": b},
        "coefficients": [a, b],
        "fitted_values": [float(v) for v in fitted],
        **_metrics(y, fitted),
        "fit_method": "Least squares on log-log transformed data",
    }


def analyze_module4(df):
    if df is None or len(df) < 3:
        raise ValueError("At least 3 valid daily records are required for Module 4 analysis.")

    data = df.copy()
    data["date"] = pd.to_datetime(data["date"], errors="coerce")
    data["consumption"] = pd.to_numeric(data["consumption"], errors="coerce")
    data = data.dropna(subset=["date", "consumption"]).sort_values("date")
    data = data.groupby("date", as_index=False)["consumption"].sum()

    if len(data) < 3:
        raise ValueError("At least 3 valid daily records are required.")
    if (data["consumption"] < 0).any():
        raise ValueError("Consumption values cannot be negative.")

    x = np.arange(1, len(data) + 1, dtype=float)
    y = data["consumption"].to_numpy(dtype=float)
    n = len(y)

    mean_x = float(np.mean(x))
    mean_y = float(np.mean(y))
    variance_y = float(np.var(y, ddof=1)) if n > 1 else 0.0
    std_y = float(np.std(y, ddof=1)) if n > 1 else 0.0
    covariance_xy = float(np.cov(x, y, ddof=1)[0, 1])
    pearson = _pearson(x, y)
    spearman = _pearson(_rankdata(x), _rankdata(y))

    # Linear and quadratic least-squares curve fitting
    models = []
    linear = _fit_polynomial(x, y, 1, "Linear", "y = a + bx")
    quadratic = _fit_polynomial(x, y, 2, "Quadratic", "y = a + bx + cx²")
    models.append(linear)
    models.append(quadratic)

    exponential = _fit_exponential(x, y)
    power = _fit_power(x, y)
    if exponential is not None:
        models.append(exponential)
    if power is not None:
        models.append(power)

    best_model = max(models, key=lambda item: item["r_squared"])

    # Regression line Y on X and X on Y
    var_x = float(np.var(x, ddof=1))
    var_y = variance_y
    slope_yx = covariance_xy / var_x if var_x > 0 else 0.0
    intercept_yx = mean_y - slope_yx * mean_x

    if var_y > 0 and covariance_xy != 0:
        slope_xy_as_y_over_x = var_y / covariance_xy
        intercept_xy_as_y_over_x = mean_y - slope_xy_as_y_over_x * mean_x
        denominator = 1 + slope_yx * slope_xy_as_y_over_x
        tangent = (
            abs((slope_yx - slope_xy_as_y_over_x) / denominator)
            if abs(denominator) > 1e-12 else float("inf")
        )
        angle_degrees = float(np.degrees(np.arctan(tangent)))
    else:
        slope_xy_as_y_over_x = None
        intercept_xy_as_y_over_x = None
        angle_degrees = None

    # Linear fitted line used for the primary chart
    linear_fit = np.asarray(linear["fitted_values"], dtype=float)

    return {
        "module": "Module 4 - Statistics",
        "observation_count": int(n),
        "variable_definition": {
            "x": "Sequential day index (1 = first date in uploaded dataset)",
            "y": "Daily electricity consumption (kWh)",
        },
        "descriptive_statistics": {
            "mean_consumption": mean_y,
            "median_consumption": float(np.median(y)),
            "minimum_consumption": float(np.min(y)),
            "maximum_consumption": float(np.max(y)),
            "sample_variance": variance_y,
            "sample_standard_deviation": std_y,
            "range": float(np.max(y) - np.min(y)),
        },
        "correlation": {
            "pearson_r": pearson,
            "spearman_rho": spearman,
            "covariance_xy": covariance_xy,
            "interpretation": (
                "Positive linear association" if pearson is not None and pearson > 0.3
                else "Negative linear association" if pearson is not None and pearson < -0.3
                else "Weak or no linear association" if pearson is not None
                else "Correlation is undefined for constant data"
            ),
        },
        "regression": {
            "y_on_x": {
                "equation": f"y = {intercept_yx:.6g} + ({slope_yx:.6g})x",
                "intercept": float(intercept_yx),
                "slope": float(slope_yx),
            },
            "x_on_y": {
                "equation": (
                    f"x = {mean_x - (covariance_xy / var_y) * mean_y:.6g} "
                    f"+ ({covariance_xy / var_y:.6g})y"
                    if var_y > 0 else None
                ),
                "slope": float(covariance_xy / var_y) if var_y > 0 else None,
                "intercept": float(mean_x - (covariance_xy / var_y) * mean_y) if var_y > 0 else None,
            },
            "angle_between_regression_lines_degrees": angle_degrees,
        },
        "curve_fitting": {
            "models": models,
            "best_fit_model_by_r_squared": best_model["name"],
            "note": "The highest in-sample R² is descriptive, not proof of best future forecasting performance. Use chronological validation for forecasting comparisons.",
        },
        "chart": {
            "dates": [d.strftime("%Y-%m-%d") for d in data["date"]],
            "x": [int(v) for v in x],
            "actual": [float(v) for v in y],
            "linear_fitted": [float(v) for v in linear_fit],
        },
    }
