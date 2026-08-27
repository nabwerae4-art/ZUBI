# Stage 6.1 Deployment Steps

## 1. GitHub
Push the project root to a private or public GitHub repository. Do not commit .env files, passwords, database URLs, node_modules or dist.

## 2. Render
Deploy the backend using the included render.yaml. Configure DATABASE_URL, JWT_SECRET and CORS_ORIGIN. Confirm /api/health reports database: ok.

## 3. Vercel
Deploy the frontend directory. Build: npm run build. Output: dist. Set VITE_API_URL to the live Render API URL ending in /api.

## 4. Connect
Set Render CORS_ORIGIN to the exact Vercel production URL and redeploy the backend.

## 5. Acceptance
Test Super Admin, School Admin, Teacher, Class Teacher, multi-tenant isolation, marks entry/editing, Excel import/export, MarkSheet, Report Cards, pending subjects, positions/averages, PDFs and WhatsApp/file sharing.
