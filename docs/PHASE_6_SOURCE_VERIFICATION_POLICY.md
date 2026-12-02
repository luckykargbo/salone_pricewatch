# Phase 6 Source Verification Policy — Salone PriceWatch

## 1. Verification States (`AnnouncementVerificationStatus`)

| State | Badge Label | Citizen Rule |
| --- | --- | --- |
| `VERIFIED_OFFICIAL` | `Verified Official Source` | Confirmed against an authoritative government publication or document. Eligible for Featured Announcement display. |
| `PENDING_VERIFICATION` | `Pending Verification` | Awaiting source verification; never featured and never presented as a confirmed official decision. |
| `SOURCE_UNAVAILABLE` | `Source Unavailable` | Original document/URL cannot currently be accessed; UI displays an explicit warning that authenticity cannot be confirmed. |
| `WITHDRAWN_OR_INVALIDATED` | `Withdrawn / Invalidated` | Withdrawn or invalidated through verification review. |

## 2. Mandatory Integrity Safeguards

1. **Read-Only Citizen Client:** The mobile app (`announcementService.ts`) exposes only `GET` read operations. Citizens cannot create, edit, approve, withdraw, or modify verification statuses from the mobile app.
2. **No Fabricated Notices:** When no backend announcements exist, the UI renders `"No official announcements are currently available."` — zero fictional notices, reference numbers, seals, or dates.
3. **No Inferred Approval:** A `PROPOSED` notice is never promoted to `APPROVED` or `EFFECTIVE` on the client; status transitions require authoritative backend records and are preserved in `statusHistory`.
4. **Strict Separation from Market Prices & Forecasts:** Official announcement reference prices are stored in `AnnouncementCommodityItem` and are never merged into observed market price histories, Phase 5 statistics, or Phase 8 forecasts.
