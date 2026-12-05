# GPS

GPS is a Next.js web application with PlaceBook, Gamify, and SkilledInn modules.

## Local development

Use Node.js 22 or newer.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `DATABASE_CONNECTION_STRING` to a MongoDB Atlas URI.
4. Set `SESSION_SECRET` to a random value of at least 32 bytes.
5. Start the app with `npm run dev`.

The MongoDB URI and session secret are server-only values. Never commit `.env.local`.

Generate a session secret locally with:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

## Existing account migration

Existing account passwords were previously stored as plain text. Before deploying this version, set the rotated MongoDB URI in `.env.local` and run:

```sh
node scripts/hash-existing-passwords.mjs
```

The migration skips passwords already stored in the new scrypt format and can safely be rerun.

## Deploy on Vercel

Import this GitHub repository into Vercel as a Next.js project. Keep the project root at `./`, use Node.js 22, and add `DATABASE_CONNECTION_STRING` and `SESSION_SECRET` as server-side environment variables for Production and Preview. Deploy after the database password rotation and password migration are complete.
