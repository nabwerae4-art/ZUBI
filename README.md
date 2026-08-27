# ZUBI Online — GitHub Deployment Package

This repository contains the ZUBI frontend (Vite/React) and backend (Express/Prisma/PostgreSQL).

## Important
GitHub stores the source code; it does not run this full-stack application by itself. Deploy the `frontend` folder to Netlify and the `backend` folder to Render (or another Node host), with PostgreSQL.

## 1. Upload to GitHub
Create a new GitHub repository and upload/extract all files in this package. Do not upload real `.env` files or production secrets.

## 2. Backend on Render
- Root directory: `backend`
- Build command: `npm install && npm run prisma:generate`
- Pre-deploy command: `npx prisma db push --accept-data-loss && npm run prisma:seed`
- Start command: `npm start`
- Health check: `/api/health`
- Environment variables: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `NODE_ENV=production`

Set `CORS_ORIGIN` to the exact Netlify site URL.

## 3. Frontend on Netlify
- Base directory: `frontend`
- Build command: `npm run build`
- Publish directory: `frontend/dist` when configuring from repository root, or `dist` when Base directory is `frontend`.
- Environment variable: `VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api`

`netlify.toml` is included for the Base-directory setup.

## 4. First login
The Prisma seed creates the Super Admin:
- Username: `Admin`
- Temporary password: `ChangeMe#2026`

Change the password/credentials strategy before production use.

## 5. Local verification
Frontend:
```bash
cd frontend
npm install
npm run build
```
Backend:
```bash
cd backend
npm install
npx prisma generate
npm start
```

## Production notes
The package uses Prisma `db push` for first deployment because the original project does not contain migration history. For long-term production, create and commit Prisma migrations and switch the deployment to `prisma migrate deploy`.
