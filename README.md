# Acme Widgets — a demo app that uses Nimbus as its login engine

This is a deliberately tiny second application, used to prove out the "standalone
service" integration pattern described in Nimbus's `ARCHITECTURE_COMPARISON.md` and
`USAGE.md`. It has:

- **No login form**
- **No register form**
- **No password handling anywhere**
- **No user database**

Every one of those responsibilities belongs to Nimbus. This app's entire job is: send
people to Nimbus to log in, and verify the token Nimbus hands back
(`lib/requireNimbusAuth.js` — the only "auth" code in the whole project, about 30
lines).

## How it works

1. The home page shows **Log in** / **Create an account** buttons when you're not
   authenticated.
2. Clicking either sends you to Nimbus (`{NIMBUS_URL}/app?redirect=...`), where you
   register or sign in on Nimbus's own UI — locally, or via Google/GitHub if Nimbus has
   those configured.
3. Nimbus redirects you back to this app's home page with `accessToken` and
   `refreshToken` in the query string.
4. This app's frontend (`public/app.js`) stores those tokens and calls its own
   backend, `GET /api/me`.
5. That backend route is protected by `requireNimbusAuth` (`lib/requireNimbusAuth.js`),
   which calls Nimbus's `GET /api/auth/verify` to check the token and find out whose
   it is — this app never sees a password or touches a JWT secret.
6. The page then shows "Welcome back, `<name>`" using exactly what Nimbus returned.

**Logging out** here only clears this app's local copy of the tokens — it does not log
you out of Nimbus itself or any other application using it, which is the correct
behavior for single sign-on (signing out of one app shouldn't sign you out of every
app).

## Setup

You need a running Nimbus instance first (the main project this demo integrates with).

**1. Start Nimbus** (in the `user-management-system` project, if not already running):
```bash
npm install
npm start   # defaults to http://localhost:3000
```

**2. Trust this app's callback URL in Nimbus.** In Nimbus's `.env`:
```
ALLOWED_REDIRECT_URIS=http://localhost:3001/
```
(If Nimbus already has other trusted URLs listed, add this as another comma-separated
entry rather than replacing them.) Restart Nimbus after changing `.env`.

You do **not** need to add anything to `ALLOWED_ORIGINS` for this demo — this app's
frontend never calls Nimbus's API directly from the browser; only its own backend
calls Nimbus, which isn't subject to browser CORS at all.

**3. Set up and run this app:**
```bash
npm install
cp .env.example .env
npm start   # runs on http://localhost:3001
```

**4. Open http://localhost:3001** and click "Create an account" or "Log in."

## Files

```
nimbus-demo-app/
├── server.js               # Express app: serves the frontend, exposes /api/me
├── lib/
│   └── requireNimbusAuth.js  # The entire integration — verifies tokens against Nimbus
└── public/
    ├── index.html
    ├── style.css
    └── app.js                 # Redirect-to-Nimbus, token pickup, logout
```

## Trying it with a second demo app

To see genuine single sign-on, run a *third* app the same way, pointed at the same
Nimbus instance, with its own callback URL added to `ALLOWED_REDIRECT_URIS`. Log in
once through either app, then visit the other — with the same Nimbus session, you'd
only need to log in again once your access token expires (15 minutes by default),
using `POST /api/auth/refresh` rather than a full login. This demo app doesn't
implement that refresh call to keep it minimal — see `USAGE.md` §3, Step 5 in the
Nimbus project for how to add it.
