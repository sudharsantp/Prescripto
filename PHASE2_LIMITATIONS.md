# Phase 2 development checkpoint limitations

This checkpoint is for local development only, not production deployment or handling real patient data. Keep online payments disabled (`RAZORPAY_ENABLED=false` and do not enable the frontend payment flag).

- Verify MongoDB transactions against an isolated replica set, including booking rollback and cancellation slot release.
- Test concurrent booking of the same slot and concurrent payment verification/webhook settlement, including duplicate events and interrupted transactions. Existing mock tests do not establish database consistency.
- Implement and verify a captured-payment refund and reconciliation workflow, including payments captured after cancellation, before enabling payments.
- Complete browser verification of the doctor dashboard and admin doctor management. Verify image content, upload size limits and temporary-file cleanup on both success and failure. Review API error sanitization and authorization boundaries end to end.
- Before any deployment, rotate credentials previously exposed in Git history: MongoDB database user, Cloudinary secret, Razorpay keys and webhook secret, admin credentials, and JWT secret. Update hosting configuration securely; rotating the JWT secret invalidates existing sessions.
- Do not deploy or enable online payments until these checks and an appropriate production security review are complete. Use Razorpay Test Mode only for development and demonstrations; never initiate a real payment during verification.
