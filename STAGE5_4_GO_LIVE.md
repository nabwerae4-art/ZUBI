# ZUBI Stage 5.4 — Go-Live

## Render
1. Push this project to GitHub.
2. In Render, choose **New → Blueprint** and select the repository. Render Blueprints read `render.yaml` from the repository root.
3. Set `DATABASE_URL` to the Render Postgres connection string.
4. Set `JWT_SECRET` to a unique long random secret.
5. Set `CORS_ORIGIN` to the exact Vercel production URL.
6. Deploy and wait for the API health check. Open `/api/health`; it should report `ok: true` and `database: ok`.
7. Do not use the sample credentials in production.

## Vercel
1. Import the repository as a Vercel project.
2. Set **Root Directory** to `frontend`.
3. Build command: `npm run build`.
4. Output directory: `dist`.
5. Add `VITE_API_URL=https://YOUR-RENDER-SERVICE.onrender.com/api` under Production environment variables. Vite exposes build-time client variables only when prefixed with `VITE_`.
6. Deploy.

## Live acceptance test
- Open Vercel URL on Android and desktop.
- Login as School Admin.
- Create academic year, term and exam before marks entry.
- Register grade/stream, subjects, students and class teacher.
- Enter partial marks; verify blanks remain pending.
- Import an Excel file without manually selecting grade/stream/subject when the workbook contains those identifiers.
- Verify imported marks appear in the MarkSheet.
- Generate a Report Card and verify the exact same marks appear.
- Verify positions, averages, best/worst subjects and pending subjects.
- Download subject Excel and re-import it.
- Use **Share Marks to ADMIN** and **Share Report Card**.
- Create a second school and verify it cannot see the first school's data.
- Block the second school from Super Admin and verify login is refused.

## Important deployment limitation
I can prepare the repository and deployment configuration here, but I cannot click Deploy inside your private Render/Vercel accounts without those accounts being connected. The commands above are the final account-side actions.
