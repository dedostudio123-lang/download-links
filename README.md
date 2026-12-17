# Seronel Downloads

A responsive, link-only downloads directory. You add a title and URL; visitors see a card and click **Open**. Files stay on their original hosting service.

## 1. Create the Neon database

1. Create a project at https://neon.com/
2. Copy the PostgreSQL connection string.
3. Keep it private. Do not put it in frontend code or commit it to GitHub.

The app creates its `links` table and session table on first startup.

## 2. Configure environment variables

Copy `.env.example` to `.env` for local development, then set:
- `DATABASE_URL`: Neon connection string
- `SESSION_SECRET`: long random secret (32+ characters)
- `ADMIN_PASSWORD`: a strong private password

Never upload `.env` to GitHub. It is excluded by `.gitignore`.

## 3. Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm start
```

Open http://localhost:3000

Tap **Admin** to sign in and add links. Use full `https://` URLs.

## 4. Deploy

1. Push this project to a private or public GitHub repository.
2. In Render, create **New → Web Service** and connect the repository.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables in Render:
   - `DATABASE_URL`
   - `SESSION_SECRET`
   - `ADMIN_PASSWORD`
   - `NODE_ENV` = `production`
6. Deploy. Render provides your public website URL.

## Important notes

- This app stores URLs and descriptions only; it does not host, scan, or proxy files.
- A link may open a web page rather than immediately download. The destination service controls download behavior.
- Only publish files and links you have permission to share. Check unknown downloads before opening them.
- Use HTTPS links from trusted sources. Do not publish deceptive links or files that violate others' rights.
- Admin access is protected by a password and server-side session. Choose a strong password and keep environment variables private.
