# OVER TUNISIA V4

## Features
- Public searchable links: search runs against Neon Postgres and matches title, description, and category.
- Category filters: Apps, Files, Images, Other.
- Admin panel at `/admin`.
- Admin can upload a square app icon from a phone or computer (JPG, PNG, WebP; max 3 MB).
- Uploaded images are stored as binary data in the existing Neon Postgres database. No Cloudinary, Firebase Storage, or paid image-host account is required.
- The existing looping background video remains in `public/background.mp4`.

## Render environment variables
Keep the existing values:
- `DATABASE_URL`: Neon Postgres connection string.
- `SESSION_SECRET`: long random secret.
- `ADMIN_PASSWORD`: private admin password.
- `NODE_ENV`: `production`.
- `PORT`: Render supplies this automatically; it is okay if not set manually.

No new environment variables or external image-storage accounts are needed.

## Important free-tier note
This avoids adding another image-hosting service, but it is not unlimited. Images occupy your Neon database storage and image views use data transfer. Neon Free has published storage and transfer quotas, and Render also has free-service limits. Resize/compress icons and keep backups. There is no honest way to promise unlimited free storage forever.

## Deploy
Replace the project files in your connected GitHub repository with this ZIP's contents, commit, and let Render deploy. Do not upload `.env` or real passwords to GitHub.
