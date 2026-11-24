# JanSahay authentication API

Express API with MongoDB/Mongoose user storage, bcrypt password hashes, JWT sessions, and one-time verification codes over email.

## Local setup

1. Copy `.env.example` to `.env`.
2. Set `MONGODB_URI` to your MongoDB Atlas URI. URL-encode reserved characters in the database username or password (for example, `@` as `%40`). Use a newly rotated database password because the previous URI was shared in chat.
3. Set long, random `JWT_SECRET` and `OTP_SECRET` values.
4. Create a Groq API key and set `GROQ_API_KEY` in `pbl_Back-End/.env`. The default model is `qwen/qwen3.8-27b`; you can change it with `GROQ_MODEL`. Keep the key on the backend; never put it in the frontend or commit it. Groq applies account-level rate limits, so free usage is not unlimited.
5. Configure SMTP values for email codes.
6. For Google sign-in, create a Google OAuth **Web application** client and set its client ID as `GOOGLE_CLIENT_ID` in this backend `.env` and `VITE_GOOGLE_CLIENT_ID` in `pbl_Front-End/.env`. Add your front-end origins (for example `http://localhost:5173`) to the OAuth client's authorized JavaScript origins.
7. Start the API with `npm run dev` or `npm start`. The default address is `http://localhost:5000`.

## Routes

- `POST /api/auth/signup/request-otp` — accepts `name`, `phone`, `dob`, `email`, `password`, and optional `preferredCategories`; sends the verification code to the email address. The phone number is retained as profile information.
- `POST /api/auth/signup/verify` — accepts `challengeId` and six-digit `code`; creates the account and returns a JWT and public user.
- `POST /api/auth/login/request-otp` — accepts `email` and `password`; sends a code to the verified email address.
- `POST /api/auth/login/verify` — accepts `challengeId` and `code`; returns a JWT and public user.
- `POST /api/auth/google` — accepts a Google Identity Services ID credential, verifies its signature, issuer, audience, and verified email on the server, then returns a JanSahay JWT and public user.
- `POST /api/auth/otp/resend` — accepts `challengeId`; resends after a server-enforced two-minute cooldown, up to three times per challenge.
- `GET /api/auth/me` and `PATCH /api/auth/me` — require `Authorization: Bearer <token>`.
- `GET /api/auth/saved-schemes` and `PUT /api/auth/saved-schemes` — read or update saved scheme IDs for the signed-in account; both require a JWT.
- `GET /api/dashboard` — returns the newest schemes, top official-page opens over the last 30 days, and schemes matching the signed-in user's preferred categories; requires a JWT.
- `GET /api/health` — API/database readiness check.
- `POST /api/assistant/chat` — uses Groq's text-to-text API with the full JanSahay website knowledge, relevant current MongoDB scheme details, and aggregated official-link click trends. Signed-in users can ask about their display name and saved schemes; these private lookups are answered locally and are not sent to Groq. Other chat messages and selected public scheme context are sent to Groq. Requests are limited to 60 per minute per IP for abuse protection; Groq account rate limits also apply.

Codes expire after ten minutes and allow five attempts. OTP codes are stored as keyed hashes and are never returned by the API. Resend requests are limited to three per challenge, with a two-minute cooldown. Saved scheme IDs are stored on the authenticated MongoDB user document, so each account sees only its own saved list.
