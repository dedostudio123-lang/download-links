# Over Tunisia — Downloads Link Directory

A public website where visitors can browse links. The administrator signs in at `/admin` and adds a title, URL, description and category. The app stores link records in Neon PostgreSQL; files remain on their original hosting services.

## Neon
Create a PostgreSQL project at https://neon.com and copy its connection string.

## Render environment variables
Set these in Render → your Web Service → Environment:
- `DATABASE_URL`: Neon connection string
- `SESSION_SECRET`: long random secret (32+ characters)
- `ADMIN_PASSWORD`: your private admin password
- `NODE_ENV`: `production`

Never put secrets in GitHub or share them in screenshots.

## Deploy settings
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Root directory: leave blank

The database tables are created automatically on first successful startup.

## Admin
Open `https://YOUR-SITE.onrender.com/admin` and sign in with `ADMIN_PASSWORD`.
The public homepage is `/`.

## Important
Only publish links you have permission to share. Links open on their original destination; the app does not host or proxy the files. The destination site controls whether a click opens a page or starts a download.

The uploaded MP4 is used as a muted, looping background video with the still image as its poster. The Express app trusts Render's HTTPS proxy so secure admin session cookies can work correctly.
