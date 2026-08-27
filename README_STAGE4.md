# ZUBI Online Multi-Tenant — Stage 4

Stage 4 adds production-oriented security and reporting/import features on top of Stage 3.

## Added
- Password reset request/confirm API with expiring hashed reset tokens.
- Audit logs for school events and login activity.
- Strict CORS configuration via `CORS_ORIGIN`.
- Smart Excel import that detects student, grade, stream, subject, exam, term and year from workbook columns where present.
- Subject Excel export.
- Actual Excel file sharing through the Android/Web Share API using **Share Marks to ADMIN** when the browser supports file sharing; otherwise it falls back to WhatsApp text.
- Student report card data now includes the automatically assigned class teacher.
- Whole-grade MarkSheet/report PDF generation.
- Marks, positions and report cards remain sourced from PostgreSQL.
- Blank marks remain PENDING and can be corrected later.

## Database
Run Prisma generation and migrations against PostgreSQL:

```bash
npm install
npx prisma generate
npx prisma migrate dev --name stage4
```
For production use `npx prisma migrate deploy`.

## Environment
Backend:
- DATABASE_URL
- JWT_SECRET
- CORS_ORIGIN (comma-separated frontend origins)
- NODE_ENV=production

Frontend:
- VITE_API_URL=https://YOUR-API/api

## Important WhatsApp limitation
A browser cannot force WhatsApp to be the only target of Android's native file-share sheet. When `navigator.share({files:[file]})` is supported, ZUBI shares the real generated XLSX file; the user can choose WhatsApp. If file sharing is unavailable, ZUBI opens WhatsApp with a prepared message and the Excel remains downloaded for manual attachment.
