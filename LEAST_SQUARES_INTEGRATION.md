# ELECTRA – Module 4 Least Squares Integration

This build keeps the existing ELECTRA frontend, CSV upload, dashboard, analytics, records, reports, and API routes. The daily and monthly forecast engine now uses the Module 4 syllabus concept **Principle of Least Squares – linear curve fitting**:

\[
y = a + bx
\]

- **X:** elapsed calendar days from the first uploaded date (first date is X = 0).
- **Y:** electricity consumption in kWh.
- **a:** least-squares intercept.
- **b:** least-squares slope (change in fitted consumption per day).

The backend calculates the fitted equation from the uploaded records and extrapolates the next 7 or 30 calendar days. Forecast responses retain `daily_predictions`, `total_predicted_consumption`, `forecast_days`, and `evaluation` so the existing frontend can continue using the same endpoints. The monthly endpoint continues to aggregate the 30 daily estimates by calendar month.

## Run on Windows

1. Extract this ZIP to a new folder (keep your previous project as a backup).
2. Open the extracted `ELECTRA` folder in VS Code.
3. Open Terminal in the project root (the folder containing `backend` and `frontend`).
4. Install dependencies:

   ```powershell
   python -m pip install -r backend/requirements.txt
   ```

5. Start the API:

   ```powershell
   python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8001
   ```

6. Open `frontend/index.html` in your browser, upload a CSV containing `date` and `consumption` columns, then generate a 7-day or 30-day forecast.
7. API documentation is available at `http://127.0.0.1:8001/docs`.

## Important interpretation

The straight-line model represents the historical trend; it does not model weekly cycles, weather, occupancy, or sudden appliance changes. Future estimates are extrapolations, not guaranteed readings. The API reports chronological holdout MAE/RMSE when there are at least five records; with fewer records, it reports in-sample fit metrics and labels them accordingly. Negative mathematical estimates are clipped to zero because negative electricity consumption is not physically meaningful.

The API currently keeps the most recently uploaded dataset in memory. Restarting the backend clears that dataset, so upload the CSV again after a restart.
