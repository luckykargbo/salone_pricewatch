# Phase 6 Announcement Specification — Salone PriceWatch

**Screens Implemented:**
1. **Government Announcements (Public Information Centre)** — `mobile/src/app/(tabs)/alerts.tsx` (`AnnouncementsCentreView`)
2. **Official Announcement Detail** — `mobile/src/app/announcements/[announcementId].tsx` (`AnnouncementDetailView`)
3. **Home Dashboard Integration** — `mobile/src/app/(tabs)/home.tsx` now navigates directly to `/announcements/[announcementId]` on announcement selection and to `/(tabs)/alerts` for **View All**.

---

## 1. Announcement Lifecycle & Status Definitions

| Status | UI Label | Definition |
| --- | --- | --- |
| `PROPOSED` | `Proposed — Not Approved` | Published as a proposal; has **not** yet received official approval. Never presented as approved or effective. |
| `APPROVED` | `Approved` | Approved by the relevant authority; effective date may still be in the future. |
| `EFFECTIVE` | `Effective — In Force` | Reached its stated effective date and is in force according to the authoritative source. |
| `WITHDRAWN` | `Withdrawn` | Formally withdrawn by the issuing authority. |
| `EXPIRED` | `Expired` | No longer applicable according to its stated validity period or source. |

Status is always communicated via **both icon and explicit text label** (never colour alone).

---

## 2. Expandable Categories (`mobile/src/data/announcementCategories.ts`)

1. Official Commodity Price Decisions
2. Fuel and Energy Price Announcements
3. Food and Agriculture Policies
4. Market and Trade Regulations
5. Consumer Protection Notices
6. Essential Commodity Supply Updates
7. Other Government Price-Related Announcements

*(Application-level organization categories — not represented as an official government taxonomy unless established by an authoritative source.)*

---

## 3. Public Access, Search, Filters & Detail Sections

- **Guest Access:** Both the Announcements Centre and Announcement Detail screens are publicly readable without registration.
- **Search & Filters:** Search across title, issuing authority, commodity, reference number, category, summary, and content; filter by all 5 statuses, 7 categories, issuing authority, commodity, publication date, and effective date, with Clear All Filters and incremental Load More pagination.
- **Detail Screen (A–G + History + Share):** Header, Official vs Explanatory Summary, Full Content + Official Document link, Validity Dates (`"Not specified in the available source"` for unknown dates), Affected Commodities (explicitly marked as announcement reference values, never market observations), Geographic Applicability, Status History Timeline, Source & Verification card, and Share Announcement.
