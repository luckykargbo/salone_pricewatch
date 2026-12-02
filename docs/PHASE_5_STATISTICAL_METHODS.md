# Phase 5 Statistical Methods — Salone PriceWatch

All statistical computations in `mobile/src/services/intelligence/priceAnalytics.ts` are deterministic, unit-checked, and operate strictly on **observed market prices** (excluding official government announcements and future forecasts).

---

## 1. Record Inclusion & Compatibility Rules (`isComparableRecord`, `filterObservations`)

Before computing any statistic, every observation is validated:
1. `price` must be a finite positive number (`price > 0`).
2. `unit` must match the commodity's reference unit (case- and whitespace-normalized).
3. `specification` must match the commodity's reference specification.
4. `currencyCode` must match (`SLE`).
5. `observationDate` must parse to a valid timestamp inside the selected period bounds.
6. When `verifiedOnly` is enabled (default), `verificationStatus === 'VERIFIED'` is required.
7. Every rejected record is counted in `excludedCount` and disclosed in the UI.

---

## 2. Statistical Formulas (`computePriceStatistics`)

Given \(n\) chronologically sorted, comparable observations \(p_1, p_2, \dots, p_n\) and value-sorted observations \(s_1 \le s_2 \le \dots \le s_n\):

- **Minimum Observed Price:** \(\min = s_1\)
- **Maximum Observed Price:** \(\max = s_n\)
- **Arithmetic Mean (Average):** \(\bar{p} = \frac{1}{n}\sum_{i=1}^{n} p_i\) (rounded to 2 decimal places)
- **Median:**
  - If \(n\) is odd: \(s_{(n+1)/2}\)
  - If \(n\) is even: \(\frac{s_{n/2} + s_{n/2 + 1}}{2}\)
- **Latest Observed Price:** \(p_{\text{current}} = p_n\)
- **Previous Comparable Observed Price:** \(p_{\text{prev}} = p_{n-1}\) (defined only when \(n \ge 2\))
- **Absolute Price Change:** \(\Delta p = p_{\text{current}} - p_{\text{prev}}\)
- **Percentage Price Change:**
  $$\Delta\% = \frac{p_{\text{current}} - p_{\text{prev}}}{p_{\text{prev}}} \times 100$$
  Returns `null` safely whenever \(p_{\text{prev}} \le 0\) or \(n < 2\) — never produces `Infinity` or `NaN`.

---

## 3. Movement Classification (`classifyMovement`)

| Classification | Rule |
| --- | --- |
| `INSUFFICIENT_DATA` | \(n < 2\) or \(\Delta\%\) is `null`. Missing data is **never** labeled `STABLE`. |
| `INCREASING` | \(\Delta\% \ge +1.0\%\) |
| `DECREASING` | \(\Delta\% \le -1.0\%\) |
| `STABLE` | \(-1.0\% < \Delta\% < +1.0\%\) with at least 2 comparable verified observations |

---

## 4. Market & District Aggregation

- **Market Comparison:** Selects the latest verified compatible observation per `marketId`. Ranks only compatible records and flags `hasMixedObservationDates = true` whenever compared markets were observed on different calendar dates.
- **District Comparison:** Computes the arithmetic mean of verified comparable observations per `districtId` and attaches an explicit coverage caveat whenever `marketCount === 1` (*"Based on 1 market only — does not represent a district-wide average."*). Missing districts are omitted rather than estimated.
