# ZUBI Stage 6.2 — Live Deployment Runbook

## 1. GitHub
Push the complete `zubi-online` directory to a private GitHub repository. Never commit `.env` or production secrets.

## 2. Render
Use **New → Blueprint** and select the repository. Render reads `render.yaml` from the repository root and can create the web service/database described there. After deployment, confirm `/api/health` reports the database is healthy.

Required API environment variables:
- DATABASE_URL
- JWT_SECRET
- CORS_ORIGIN
- NODE_ENV=production
- SUPER_ADMIN_USERNAME
- SUPER_ADMIN_PASSWORD

## 3. Database
Use Render Postgres for the production database. Render provides managed PostgreSQL and backup/recovery options. Do not use the free database for a real production school deployment; Render documents free instances as intended for testing/preview.

## 4. Vercel
Deploy `frontend` as the Vite frontend. Set:
`VITE_API_URL=https://YOUR-API.onrender.com/api`

Build: `npm run build`
Output: `dist`

## 5. Connect
Copy the final Vercel production URL into Render `CORS_ORIGIN` and redeploy the API.

## 6. Acceptance tests
A deployment is accepted only after these pass:
- API health/database
- Super Admin login
- school registration
- school blocking
- two-school isolation
- teacher/class-teacher authorization
- term/year/exam setup
- marks entry and editing
- automatic Excel import identification
- MarkSheet synchronization
- Report Card synchronization
- positions/averages/best/poor subjects
- pending subjects
- PDF download
- Excel download/re-import
- Share Marks to ADMIN
- Report Card sharing
- Android and desktop operation
