# ZUBI Stage 5.3 — Go-Live Deployment

This package contains the deployment configuration. Actual deployment must be performed in the owner's Render/Vercel accounts; this chat cannot log into those accounts or create services on the user's behalf.

## Render
1. Push this project to GitHub.
2. Render → New → Blueprint → select the repository. Render Blueprints use `render.yaml` to define services/databases.
3. Create the PostgreSQL database and Node API.
4. Set `DATABASE_URL` to the connection string supplied by the Render Postgres database.
5. Set `JWT_SECRET` to a long random secret.
6. Set `CORS_ORIGIN` to the final Vercel URL.
7. Deploy the API.
8. Test `https://YOUR-API.onrender.com/api/health`.

## Vercel
1. Import the same GitHub repository.
2. Set Root Directory to `frontend`.
3. Build command: `npm run build`.
4. Output directory: `dist`.
5. Set `VITE_API_URL=https://YOUR-API.onrender.com/api`.
6. Deploy.
7. Put the Vercel URL into Render `CORS_ORIGIN` and redeploy the API.

## Required live tests
- Super Admin login
- School registration
- School blocking/unblocking
- Two-school tenant isolation
- Teacher/Class Teacher permissions
- Student registration
- Grade/stream/subject setup
- Year/Term/Exam setup
- Marks entry and editing
- Smart Excel import
- MarkSheet synchronization
- Report Card synchronization
- Pending subjects
- Position/average analysis
- Class and student PDFs
- Excel download/re-import
- Share Marks to ADMIN
- Report Card sharing

## Security
Never commit `.env` files or production secrets to GitHub. Use hosting-provider environment variables.
