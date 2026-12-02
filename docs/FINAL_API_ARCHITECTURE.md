# Final API Architecture — Salone PriceWatch

**Backend:** Python 3.15 + FastAPI + Pydantic v2 (`backend/app/main.py`)

## Endpoint Inventory

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | Service health & sync reachability probe |
| `GET` | `/api/v1/forecasts` | Public | Paginated list of pre-generated forecasts |
| `GET` | `/api/v1/forecasts/commodity/{commodity_id}` | Public | 7/14/30-day commodity forecast (`404` on unknown ID, `422` on invalid horizon) |
| `GET` | `/api/v1/forecasts/market/{market_id}` | Public | Market-scoped forecast (`400` on invalid market ID) |
| `GET` | `/api/v1/forecasts/district/{district_id}` | Public | District-scoped forecast across 16 Sierra Leone districts |
| `GET` | `/api/v1/forecasts/models/performance` | Public | Validation metrics (`MAE`, `RMSE`, `MAPE`, `sMAPE`) for active models |
| `GET` | `/api/v1/forecasts/data-sufficiency` | Public | Eligibility audit per monitored commodity |
| `GET` | `/api/v1/forecasts/coverage` | Public | National commodity & district forecast coverage summary |
| `GET` | `/api/v1/forecasts/{forecast_id}` | Public | Single forecast lookup (`404` if missing) |
| `POST` | `/api/v1/forecasts/admin/retrain` | Protected | Blocked for citizens (`401`/`403`); reserved for server-side jobs |
