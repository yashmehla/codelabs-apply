# CodeLABS Apply • Candidate Intake & Management Portal

Standalone application and management portal for **CodeLABS** at **JMIT Radaur** (designed for `https://apply.codelabs.mxhl.in`).

---

## ⚡ Architecture
- **Intake Portal (`/`)**: Embeds the official Winter 2K27 Tally.so application form inside a Winter-themed React SPA.
- **Management Portal (`/manage` or `/admin`)**: Password-protected dashboard powered by the **Tally API** (`api/index.js`) with live submission stats, daily charts, field breakdowns, candidate inspection, CSV export, and Shortlisted / Not Shortlisted / Selected / Not Selected status tracking.

---

## 🚀 Deployment Instructions for Vercel

1. Push this repository to GitHub and import it in **Vercel**.
2. In **Project Settings → Environment Variables**, configure:

| Key | Description |
| :--- | :--- |
| **`TALLY_API_KEY`** | Your Tally API key (`Settings → API keys` in Tally). |
| **`MANAGEMENT_SECRET`** | Secret password required to unlock `/manage`. |
| **`TALLY_FORM_ID`** | Optional (defaults to `e5aP7o`). |
| **`MONGODB_URI`** | Optional MongoDB connection string to permanently persist `Shortlisted` / `Selected` statuses and reviewer notes across serverless deployments. |

3. Attach your custom domain: **`apply.codelabs.mxhl.in`**.
