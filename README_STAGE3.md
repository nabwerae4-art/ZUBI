# ZUBI Online Multi-Tenant — Stage 3

Stage 3 expands the Stage 2 foundation into an administration-ready online school system.

## Added
- School Admin setup dashboard
- School profile/logo URL settings
- Grade and stream creation/deletion endpoints
- Subject creation/deactivation endpoints
- Academic year creation with Term 1, Term 2 and Term 3
- Exam creation and deletion
- Teacher registration
- Subject/class teacher allocation UI
- Class-teacher allocation UI
- Student registration UI
- Marks editing with partial/incomplete saves
- Automatic Excel marks detection endpoint
- MarkSheet position correction
- Class/subject analysis endpoints
- Student report-card data across all exams/terms/years
- MarkSheet Excel/PDF download
- Student Report Card PDF
- Full school JSON backup download
- Super Admin school block/unblock/delete dashboard
- School block enforcement at login
- Multi-tenant school_id filtering

## Deployment
Backend remains Node/Express + Prisma + PostgreSQL. Frontend remains React/Vite.
See DEPLOYMENT.md for Render/Vercel deployment.

## Important
The backup is a JSON data export. It is intended for backup/download; a restore workflow can be added as the next stage after testing the production database.
