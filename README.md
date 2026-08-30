# CodeLABS Apply • Secure Candidate Intake Portal

Standalone, hardened MERN application portal for **CodeLABS** at **JMIT Radaur** (designed for `https://apply.codelabs.mxhl.in`).

---

## 🛡️ Security Features
- **Origin Firewall**: Rejects any request not originating from `https://codelabs.mxhl.in` or `https://apply.codelabs.mxhl.in`.
- **Bot Honeypot**: Invisible honeypot field drops automated spam scripts silently.
- **Timing Check**: Rejects submissions completed in under 3.5 seconds.
- **IP Rate Limiting**: Max 5 submissions per IP per hour.
- **Duplicate Prevention**: Unique index on Roll Number and Email.
- **Dedicated Database**: Connects to `forms.trrmzp5.mongodb.net` cluster.
- **Admin Review Dashboard (`/admin`)**: Passkey-protected candidate table with 1-click CSV export (Passcode: `CodeLABS2026`).

---

## 🚀 Deployment Instructions for Vercel

1. Push this directory to your GitHub repository under `codelabs-club/<apply-repo-name>`.
2. Import repository in **Vercel**.
3. In **Project Settings &rarr; Environment Variables**, add:

| Key | Value |
| :--- | :--- |
| **`MONGODB_URI`** | `mongodb+srv://REDACTED_USER:REDACTED_PASSWORD@forms.trrmzp5.mongodb.net/codelabs_forms_db?retryWrites=true&w=majority&appName=forms` |
| **`ADMIN_SECRET_KEY`** | `CodeLABS2026` |
| **`NODE_ENV`** | `production` |

4. In Vercel Project Settings &rarr; **Domains**, attach your subdomain: **`apply.codelabs.mxhl.in`**.
