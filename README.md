# ATLAS AI 3.0 - Indian Trading Agent Dashboard

This is a local, responsive dashboard shell for Windows (Version 3.0 - IND).

## Run on Windows
1. Install Python 3.10 or newer.
2. Double-click `Launch_Trading_Terminal.bat` in the root folder or `launch_terminal.bat`.
3. Open `http://127.0.0.1:8002` in your browser.

## Current version
- Responsive dashboard layout
- FastAPI backend
- Status and market API endpoints
- Demo placeholders for NIFTY 50, BANKNIFTY and SENSEX
- No live trading or order placement
- Journal-derived adaptive brain memory and rules; this is not model-weight training

## Next integration steps
1. Choose a broker/data provider and obtain API access.
2. Connect authenticated market quotes and historical candles.
3. Add news sources and timestamp/source tracking.
4. Implement deterministic risk checks and paper-trading ledger.
5. Only after extensive testing, consider broker order execution with explicit user confirmation and hard risk limits.

Keep API keys in environment variables. Never paste keys into frontend JavaScript or commit them to source control.
