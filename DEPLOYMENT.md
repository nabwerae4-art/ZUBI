# ZUBI Stage 2 — Publish Online

## Render PostgreSQL
1. Create a PostgreSQL database on Render.
2. Copy its connection string into `DATABASE_URL`.

## Render Backend
Create a Web Service from the repository and set Root Directory to `backend`.

Build command:

```bash
npm install && npx prisma generate && npx prisma migrate deploy
```

Start command:

```bash
npm start
```

Environment variables:

```text
DATABASE_URL=<Render PostgreSQL URL>
JWT_SECRET=<long random production secret>
PORT=10000
```

Run the seed once if you want the development Super Admin. Change that password immediately.

## Vercel Frontend
Set Root Directory to `frontend`.

Build command:

```bash
npm run build
```

Environment variable:

```text
VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api
```

## Production requirements
- Use a long random JWT secret.
- Never commit `.env` files.
- Restrict CORS to the production frontend domain.
- Use HTTPS.
- Back up PostgreSQL.
- Change the seeded Super Admin password.

## Tenant security
The API derives `schoolId` from the authenticated JWT and every school-owned query is scoped to it. Do not accept a browser-supplied school ID as an authority.
