# JanSahay authentication API

Express API with MongoDB/Mongoose user storage, bcrypt password hashes, JWT sessions, and one-time verification codes over email.

## Local setup

1. Copy `.env.example` to `.env`.
2. Set `MONGODB_URI` to your MongoDB Atlas URI. URL-encode reserved characters in the database username or password (for example, `@` as `%40`). Use a newly rotated database password because the previous URI was shared in chat.
3. Set long, random `JWT_SECRET` and `OTP_SECRET` values.
4. Configure SMTP values for email codes.
5. Start the API with `npm run dev` or `npm start`. The default address is `http://localhost:5000`.

## Routes

- `POST /api/auth/signup/request-otp` — accepts `name`, `phone`, `dob`, `email`, and `password`; sends the verification code to the email address. The phone number is retained as profile information.
- `POST /api/auth/signup/verify` — accepts `challengeId` and six-digit `code`; creates the account and returns a JWT and public user.
- `POST /api/auth/login/request-otp` — accepts `email` and `password`; sends a code to the verified email address.
- `POST /api/auth/login/verify` — accepts `challengeId` and `code`; returns a JWT and public user.
- `POST /api/auth/otp/resend` — accepts `challengeId`; resends after a server-enforced two-minute cooldown, up to three times per challenge.
- `GET /api/auth/me` and `PATCH /api/auth/me` — require `Authorization: Bearer <token>`.
- `GET /api/auth/saved-schemes` and `PUT /api/auth/saved-schemes` — read or update saved scheme IDs for the signed-in account; both require a JWT.
- `GET /api/health` — API/database readiness check.

Codes expire after ten minutes and allow five attempts. OTP codes are stored as keyed hashes and are never returned by the API. Resend requests are limited to three per challenge, with a two-minute cooldown. Saved scheme IDs are stored on the authenticated MongoDB user document, so each account sees only its own saved list.
