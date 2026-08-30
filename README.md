# CodeLABS Apply • Secure Candidate Intake Portal

Standalone, hardened MERN application portal for **CodeLABS** at **JMIT Radaur** (designed for `https://apply.codelabs.mxhl.in`).

---

## 🛡️ Security Features
- **Origin Firewall**: Rejects any request not originating from `https://codelabs.mxhl.in` or `https://apply.codelabs.mxhl.in`.
- **Bot Honeypot**: Invisible honeypot field drops automated spam scripts silently.
- **Timing Check**: Rejects submissions completed in under 3.5 seconds.
- **IP Rate Limiting**: Max 5 submissions per IP per hour.
- **Duplicate Prevention**: Unique index on Roll Number and Email.
- **Dedicated Database**: Connects to isolated MongoDB Atlas cluster.
