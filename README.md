# CodeLABS Apply • Configurable Intake & Management Portal

Standalone, reusable application and management portal for **CodeLABS** at **JMIT Radaur** (designed for `https://apply.codelabs.mxhl.in`).

---

## ⚡ Architecture
- **Intake Portal (`/`)**: Dynamically loads the active hiring cohort (e.g. `Winter 2K27`, `Fall 2K27`) and embeds its Tally.so form, or displays an intake-closed notice when toggled off.
- **Management Portal (`/manage` or `/admin`)**: Password-protected dashboard powered by the **Tally API** (`api/index.js`) with live submission stats, daily charts, field breakdowns, candidate inspection, CSV export, Shortlisted / Not Shortlisted / Selected / Not Selected tracking, and **Cohort & Database Settings**.
- **MongoDB Persistence (`api/statusStore.js`)**: Uses `hiring_reviews` (scoped by `(formId, submissionId)`) and `hiring_configs` collections with serverless connection pooling (`global.__codelabsMongoCache`), with automatic `/tmp` fallback when `MONGODB_URI` is not set.

---

## 🚀 Switching Cohorts (e.g. Winter 2K27 → Fall 2K27)
You can switch cohorts in **either** of two ways:
1. **Live in `/manage` → Cohort Settings** (requires `MONGODB_URI` for permanent cloud persistence): update Cohort Name, Tally Form ID, and Intakes Open/Closed without redeploying.
2. **Via Vercel Environment Variables** (`COHORT_NAME`, `TALLY_FORM_ID`, `INTAKES_OPEN`).

---

## 🛠️ Vercel Environment Variables

| Key | Description |
| :--- | :--- |
| **`TALLY_API_KEY`** | Your Tally API key (`Settings → API keys` in Tally). |
| **`MANAGEMENT_SECRET`** | Secret password required to unlock `/manage`. |
| **`COHORT_NAME`** | Optional active cohort label (defaults to `Winter 2K27`). |
| **`TALLY_FORM_ID`** | Optional Tally form ID (defaults to `e5aP7o`). |
| **`INTAKES_OPEN`** | Optional `true` / `false` toggle (defaults to `true`). |
| **`MONGODB_URI`** | Optional MongoDB connection string to permanently persist candidate reviews and live cohort settings. |
