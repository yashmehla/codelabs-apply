# CodeLABS Apply — Cohort Recruitment & Hiring Pipeline

Configurable application portal and multi-stage candidate evaluation system for **CodeLABS** at **JMIT Radaur** ([apply.thecodelabs.org](https://apply.thecodelabs.org)).

---

## What It Does

- **Time-Gated Cohort Intake (`/`):** Dynamically checks MongoDB / env configuration (`COHORT_NAME`, `TALLY_FORM_ID`, `INTAKES_OPEN`, and IST start/end windows) before rendering the Tally application embed.
- **Tally API Integration (`/manage`):** Fetches live form questions and submissions, computes daily/categorical analytics, and keeps review state synced in MongoDB (`hiring_reviews`, `hiring_configs`, `hiring_users`).
- **3-Tier RBAC:**
  - `hiring_team` — Domain-scoped initial reviewers (`Shortlisted` / `Not Shortlisted` with mandatory evaluation notes).
  - `admin` — Approvers for Round 2 (`Interview` confirmation) and post-interview selection (`Selected` / `Rejected`, gated by `selectionUnlockAt` in IST).
  - `superadmin` — Full control over cohort windows, staff accounts, and overrides.
- **Automated & Bulk Email Dispatch (`api/hiringEmail.js`):**
  - Automatically notifies candidates via **Resend** when approved for `Interview` (`shortlist_confirmed`).
  - Supports single and batch (`/emails/batch`) manual dispatch for **Interview Schedule** (date, time, venue, custom message/WhatsApp link), **Selected**, **Not Shortlisted**, and **Rejected** emails with optional anonymous reviewer feedback.
- **Stage-Wise CSV Export:** Export all applicants or individual stages (`Pending`, `Shortlisted`, `Interview`, `Selected`, `Not Shortlisted`, `Rejected`) directly from the dashboard.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React, Vite |
| **Backend** | Node.js, Express Serverless API (`api/index.js`) |
| **Database** | MongoDB + Mongoose (with `/tmp` fallback) |
| **Integrations** | Tally REST API, Resend Email API |
| **Deployment** | Vercel |

---

## Environment Variables

See [`.env.example`](.env.example):

- `TALLY_API_KEY`, `TALLY_FORM_ID` — Tally form & submissions API
- `MANAGEMENT_SECRET` — Superadmin password & HMAC session signing key
- `MONGODB_URI` — MongoDB connection string
- `COHORT_NAME`, `INTAKES_OPEN` — Default cohort configuration
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_REPLY_TO` — Hiring email delivery

---

## Local Development

```bash
npm install
cd client && npm install && cd ..

# Start API & Vite client
npm run dev:api
npm run dev
```
