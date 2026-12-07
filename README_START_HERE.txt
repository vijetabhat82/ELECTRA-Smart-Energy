ELECTRA | SMART ENERGY ANALYTICS
================================

IMPORTANT: OPEN THE FRONTEND THROUGH THE ELECTRA BACKEND
--------------------------------------------------------
Do NOT use VS Code "Live Server" for this project.

The frontend uses same-origin API requests (API_URL is intentionally empty).
This means the webpage and API must both be served from the FastAPI server.

WINDOWS STARTUP
---------------
1. Extract this ZIP completely into a normal folder.
2. Install Python 3.11 or 3.12 and enable "Add Python to PATH".
3. Double-click START_ELECTRA.bat.
4. Wait until the terminal says:
      Uvicorn running on http://127.0.0.1:8001
5. Open Chrome and visit:
      http://127.0.0.1:8001
6. Keep the black terminal window open while using ELECTRA.

Do NOT open frontend/index.html directly.
Do NOT use http://127.0.0.1:5500 or Live Server.
Those serve the page from a different origin and will send /upload to the
wrong server, causing the "Unexpected end of JSON input" upload error.

FEATURES
--------
- Energy dashboard and analytics
- CSV upload and electricity records
- Daily (7-day) and 30-day-period forecasting
- Module 4 statistics
- Interactive Least Squares Lab
- Reports and charts
- Local dataset persistence across backend restarts

DEMO CSV
--------
Upload dataset/electricity_data.csv from the Energy Records page.
Required CSV columns:
date,consumption

API CHECKS
----------
Website:     http://127.0.0.1:8001
API docs:    http://127.0.0.1:8001/docs
Health:      http://127.0.0.1:8001/health

TROUBLESHOOTING
---------------
- If port 8001 is already in use, close the older ELECTRA terminal first.
- If the page is blank, confirm the terminal still shows Uvicorn running.
- If you previously used Live Server, close that browser tab and open
  http://127.0.0.1:8001 instead.
- If packages fail to install, check internet connectivity and Python PATH.

DEPLOYMENT LIMITATIONS
----------------------
This package is a single-workspace project/demo. Uploaded data is shared by
all visitors to the same running service. It does not yet include user login,
roles, per-user datasets, audit logs, backups, or a managed database. Do not
put confidential customer/utility data on a public deployment. A public,
commercial multi-user launch needs those controls plus HTTPS, monitoring,
backup/restore, and security review.
