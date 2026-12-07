from fastapi import FastAPI, UploadFile, File, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
import os

import pandas as pd
import numpy as np
import io

from backend.forecasting import forecast_consumption
from backend.statistics_engine import analyze_module4

app = FastAPI(
    title="ELECTRA API",
    description="Electricity Consumption and Forecasting System",
    version="1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Persist the latest dataset so a local restart does not erase the upload.
PROJECT_DIR = Path(__file__).resolve().parents[1]
FRONTEND_DIR = PROJECT_DIR / "frontend"
DATA_DIR = Path(os.environ.get("ELECTRA_DATA_DIR", PROJECT_DIR / "data"))
DATA_DIR.mkdir(parents=True, exist_ok=True)
DATASET_PATH = DATA_DIR / "latest_dataset.csv"
latest_dataset = None


@app.on_event("startup")
def load_saved_dataset():
    global latest_dataset
    if DATASET_PATH.exists():
        try:
            saved = pd.read_csv(DATASET_PATH)
            saved["date"] = pd.to_datetime(saved["date"], errors="coerce")
            saved["consumption"] = pd.to_numeric(saved["consumption"], errors="coerce")
            saved = saved.dropna(subset=["date", "consumption"])
            if not saved.empty:
                latest_dataset = saved.sort_values("date").reset_index(drop=True)
        except Exception:
            # A damaged saved file should not prevent the website from starting.
            latest_dataset = None


def calculate_least_squares(points, predict_x=None):
    """Calculate simple linear regression by the ordinary least-squares formulas."""
    if not isinstance(points, list) or len(points) < 2:
        raise ValueError("Enter at least two valid (X, Y) data points.")
    cleaned = []
    for index, point in enumerate(points, start=1):
        try:
            x_value = float(point["x"])
            y_value = float(point["y"])
        except (KeyError, TypeError, ValueError):
            raise ValueError(f"Row {index}: enter numeric X and Y values.")
        if not np.isfinite(x_value) or not np.isfinite(y_value):
            raise ValueError(f"Row {index}: values must be finite numbers.")
        cleaned.append((x_value, y_value))

    x = np.array([p[0] for p in cleaned], dtype=float)
    y = np.array([p[1] for p in cleaned], dtype=float)
    n = len(x)
    if np.ptp(x) == 0:
        raise ValueError("All X values are equal. Use at least two different X values.")

    sum_x = float(np.sum(x)); sum_y = float(np.sum(y))
    sum_x2 = float(np.sum(x*x)); sum_xy = float(np.sum(x*y))
    mean_x = float(np.mean(x)); mean_y = float(np.mean(y))
    denominator = n * sum_x2 - sum_x**2
    slope = (n * sum_xy - sum_x * sum_y) / denominator
    intercept = mean_y - slope * mean_x
    fitted = intercept + slope*x
    residuals = y - fitted
    sse = float(np.sum(residuals**2))
    sst = float(np.sum((y-mean_y)**2))
    r2 = float(1 - sse/sst) if sst > 0 else 1.0
    mae = float(np.mean(np.abs(residuals)))
    rmse = float(np.sqrt(np.mean(residuals**2)))
    prediction = None
    if predict_x is not None:
        try: px = float(predict_x)
        except (TypeError, ValueError): raise ValueError("Prediction X must be a number.")
        if not np.isfinite(px): raise ValueError("Prediction X must be a finite number.")
        prediction = {"x": px, "y": float(intercept + slope*px)}

    rows = []
    for i, (xv, yv, yhat, error) in enumerate(zip(x, y, fitted, residuals), start=1):
        rows.append({"row": i, "x": float(xv), "y": float(yv), "x_squared": float(xv*xv),
                     "xy": float(xv*yv), "fitted_y": float(yhat), "residual": float(error),
                     "residual_squared": float(error*error)})
    return {
        "n": n, "sums": {"sum_x": sum_x, "sum_y": sum_y, "sum_x_squared": sum_x2, "sum_xy": sum_xy},
        "means": {"mean_x": mean_x, "mean_y": mean_y},
        "equation": f"y = {intercept:.6g} + ({slope:.6g})x",
        "intercept": float(intercept), "slope": float(slope),
        "metrics": {"sse": sse, "mae": mae, "rmse": rmse, "r_squared": r2},
        "prediction": prediction, "rows": rows,
        "chart": {"x": x.tolist(), "actual": y.tolist(), "fitted": fitted.tolist()}
    }


@app.get("/")
def home():
    return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/upload")
async def upload_dataset(file: UploadFile = File(...)):
    global latest_dataset

    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a CSV file."
        )

    try:
        content = await file.read()

        if not content or len(content) > 10 * 1024 * 1024:
            raise ValueError("Invalid or oversized CSV file.")

        df = pd.read_csv(io.BytesIO(content))
        df.columns = df.columns.str.strip().str.lower()

        if not {"date", "consumption"}.issubset(df.columns):
            raise ValueError(
                "CSV must contain date and consumption columns."
            )

        df = df[["date", "consumption"]].copy()

        df["date"] = pd.to_datetime(
            df["date"], errors="coerce"
        )

        df["consumption"] = pd.to_numeric(
            df["consumption"], errors="coerce"
        )

        df = df.dropna()

        if df.empty:
            raise ValueError("No valid records found.")

        if (df["consumption"] < 0).any():
            raise ValueError("Negative consumption is invalid.")

        # Combine duplicate dates
        df = (
            df.groupby("date", as_index=False)["consumption"]
            .sum()
            .sort_values("date")
            .reset_index(drop=True)
        )

        latest_dataset = df
        # Keep the most recent dataset available after a backend restart.
        df.to_csv(DATASET_PATH, index=False)

        return {
            "message": "Dataset uploaded successfully",
            "total_records": len(df),
            "total_consumption": round(
                float(df["consumption"].sum()), 2
            ),
            "average_consumption": round(
                float(df["consumption"].mean()), 2
            ),
            "peak_consumption": round(
                float(df["consumption"].max()), 2
            ),
            "records": [
                {
                    "date": row["date"].strftime("%Y-%m-%d"),
                    "consumption": float(row["consumption"])
                }
                for _, row in df.iterrows()
            ]
        }

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@app.get("/statistics/module4")
def module4_statistics():
    """
    Module 4: Statistics.
    Uses sequential day index as X and electricity consumption (kWh) as Y.
    """
    if latest_dataset is None:
        raise HTTPException(
            status_code=400,
            detail="Upload an electricity dataset first."
        )

    try:
        return analyze_module4(latest_dataset)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Statistical analysis failed: {str(error)}"
        )


@app.get("/statistics/least-squares/uploaded")
def least_squares_uploaded_data():
    if latest_dataset is None:
        raise HTTPException(status_code=400, detail="Upload an electricity dataset first.")
    data = latest_dataset.sort_values("date").reset_index(drop=True)
    return {"points": [{"x": i, "y": float(row["consumption"]),
                        "date": row["date"].strftime("%Y-%m-%d")}
                       for i, (_, row) in enumerate(data.iterrows(), start=1)]}


@app.post("/statistics/least-squares")
def least_squares_interactive(payload: dict = Body(...)):
    try:
        return calculate_least_squares(payload.get("points", []), payload.get("predict_x"))
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.get("/forecast/daily")
def daily_forecast():
    if latest_dataset is None:
        raise HTTPException(
            status_code=400,
            detail="Upload an electricity dataset first."
        )

    try:
        return forecast_consumption(
            latest_dataset,
            horizon=7
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@app.get("/forecast/monthly")
def monthly_forecast():
    if latest_dataset is None:
        raise HTTPException(
            status_code=400,
            detail="Upload an electricity dataset first."
        )

    try:
        result = forecast_consumption(
            latest_dataset,
            horizon=30
        )

        predictions = pd.DataFrame(
            result["daily_predictions"]
        )

        predictions["date"] = pd.to_datetime(
            predictions["date"]
        )

        predictions["month"] = (
            predictions["date"].dt.strftime("%Y-%m")
        )

        monthly_totals = (
            predictions.groupby("month")[
                "predicted_consumption"
            ].sum().round(2).to_dict()
        )

        result["monthly_totals"] = monthly_totals

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

# Serve the complete frontend from the same FastAPI origin.
# API routes above take priority; CSS/JS assets are served from frontend/.
app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
