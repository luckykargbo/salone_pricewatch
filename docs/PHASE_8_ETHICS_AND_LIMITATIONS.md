# Phase 8 — Ethics, Transparency & Limitations

---

## 1. Ethical Commitments for Public Price Information

Essential commodity prices directly affect household food security and livelihoods across Sierra Leone. Salone PriceWatch enforces strict ethical guardrails:

1. **No Fabricated Forecasts:** The system never invents historical market data, synthetic backfills, or placeholder predictions. When data is insufficient, citizens see an explicit `Forecast Unavailable` state explaining why.
2. **No False Certainty:** Every forecast display includes the mandatory disclaimer:
   > *"These figures are statistical estimates based on available historical observations. They are not guaranteed future prices or official government price decisions."*
3. **Strict Separation of Authority:** Observed market prices, official government announcements (e.g., PRA fuel adjustments, Ministry of Trade notices), and statistical ML forecasts are never mixed in charts, database tables, or training inputs.
4. **Fairness & Geographic Honesty:** National or Western Area observations are never silently relabeled as provincial district forecasts; district and market forecasts require verified observations for that scope.

## 2. Known Scientific & Operational Limitations

- **External Shocks:** Statistical time-series models cannot anticipate sudden foreign-exchange movements, fuel-subsidy changes, border closures, port delays, or weather shocks absent from historical price patterns.
- **Sparse Coverage:** Until regular verified market enumeration is active across all 16 districts, most commodities will remain in `INSUFFICIENT_HISTORICAL_DATA` status.
- **Interval Assumptions:** Empirical residual intervals assume approximate stationarity of forecast error variance; during periods of structural inflation, actual prices may move outside the 95% band.
- **Client Device Isolation:** Mobile devices perform zero ML computation, protecting low-end Android devices from battery/CPU drain and preventing client-side tampering with public forecasts.
