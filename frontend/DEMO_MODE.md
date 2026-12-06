# Frontend portfolio demonstration

Set `VITE_DEMO_MODE=true` at build time to use fictional bundled doctor profiles and simulated appointment selection. No backend URL is needed. Authentication, patient accounts, bookings and payments are unavailable; existing browser tokens are ignored. The demo build includes a Content Security Policy that blocks network connections to APIs and excludes the Razorpay checkout script. Google Fonts are allowed for the existing typography.

For a normal full-stack build, unset `VITE_DEMO_MODE` or set it to `false`, and configure `VITE_BACKEND_URL` as usual. Vite variables are embedded at build time; changing them requires a rebuild. Never put secrets in `VITE_` variables.

For Vercel, use the `frontend` root directory, `npm ci`, `npm run build` and output directory `dist`; set `VITE_DEMO_MODE=true` for the intended deployment environment and leave `VITE_BACKEND_URL` unset. The demo only isolates the frontend; it does not disable separately accessible backend APIs.
