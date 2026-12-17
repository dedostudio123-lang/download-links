require("dotenv").config();

const express = require("express");
const session = require("express-session");
const pgSession = require("connect-pg-simple")(session);
const { Pool } = require("pg");
const helmet = require("helmet");
const path = require("path");
const multer = require("multer");

const required = ["DATABASE_URL", "SESSION_SECRET", "ADMIN_PASSWORD"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const app = express();
app.set("trust proxy", 1);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL.includes("localhost") ? false : { rejectUnauthorized: false }
});

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) return cb(null, true);
    cb(new Error("Choose a JPG, PNG or WebP image."));
  }
});

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  store: new pgSession({ pool, createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 60 * 8
  }
}));
app.use(express.static(path.join(__dirname, "public")));

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS links (
      id BIGSERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      description TEXT DEFAULT '',
      category TEXT DEFAULT 'Other',
      image_data BYTEA,
      image_mime TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await pool.query("ALTER TABLE links ADD COLUMN IF NOT EXISTS image_data BYTEA");
  await pool.query("ALTER TABLE links ADD COLUMN IF NOT EXISTS image_mime TEXT");
  await pool.query("CREATE INDEX IF NOT EXISTS links_created_at_idx ON links (created_at DESC)");
}

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ error: "Please sign in as admin." });
}

function validHttpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

app.get("/admin", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

app.get("/api/links", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim().slice(0, 100);
    const category = String(req.query.category || "All").trim().slice(0, 40);
    const params = [];
    const where = [];
    if (q) {
      params.push(`%${q}%`);
      where.push(`(title ILIKE $${params.length} OR description ILIKE $${params.length} OR category ILIKE $${params.length})`);
    }
    if (category && category !== "All") {
      params.push(category);
      where.push(`category = $${params.length}`);
    }
    const sql = `
      SELECT id, title, url, description, category,
             (image_data IS NOT NULL) AS has_image, created_at
      FROM links
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY
        CASE WHEN $${params.length + 1}::text <> '' AND lower(title) = lower($${params.length + 1}) THEN 0
             WHEN $${params.length + 1}::text <> '' AND lower(title) LIKE lower($${params.length + 1}) || '%' THEN 1
             ELSE 2 END,
        created_at DESC
      LIMIT 250
    `;
    params.push(q);
    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load search results. Check the database connection." });
  }
});

app.get("/api/links/:id/image", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT image_data, image_mime FROM links WHERE id = $1 AND image_data IS NOT NULL",
      [req.params.id]
    );
    if (!result.rowCount) return res.sendStatus(404);
    res.set("Content-Type", result.rows[0].image_mime || "image/webp");
    res.set("Cache-Control", "public, max-age=86400");
    res.send(result.rows[0].image_data);
  } catch (err) {
    console.error(err);
    res.sendStatus(500);
  }
});

app.post("/api/admin/login", (req, res) => {
  const password = String(req.body.password || "");
  if (password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Incorrect admin password." });
  }
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: "Could not create admin session. Try again." });
    req.session.isAdmin = true;
    req.session.save(saveErr => {
      if (saveErr) return res.status(500).json({ error: "Could not save admin session. Try again." });
      res.json({ ok: true });
    });
  });
});

app.post("/api/admin/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get("/api/admin/session", (req, res) => {
  res.json({ authenticated: !!(req.session && req.session.isAdmin) });
});

app.post("/api/links", requireAdmin, imageUpload.single("image"), async (req, res) => {
  const title = String(req.body.title || "").trim().slice(0, 90);
  const url = String(req.body.url || "").trim();
  const description = String(req.body.description || "").trim().slice(0, 240);
  const category = String(req.body.category || "Other").trim().slice(0, 40) || "Other";
  if (!title || !url || !validHttpUrl(url)) {
    return res.status(400).json({ error: "Enter a title and a valid http(s) link." });
  }
  try {
    const imageData = req.file ? req.file.buffer : null;
    const imageMime = req.file ? req.file.mimetype : null;
    const result = await pool.query(
      `INSERT INTO links (title, url, description, category, image_data, image_mime)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, title, url, description, category, (image_data IS NOT NULL) AS has_image, created_at`,
      [title, url, description, category, imageData, imageMime]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not save this link. Check Neon storage limits." });
  }
});

app.delete("/api/links/:id", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query("DELETE FROM links WHERE id = $1 RETURNING id", [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: "Link not found." });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete this link." });
  }
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.code === "LIMIT_FILE_SIZE" ? "Image must be 3 MB or smaller." : err.message });
  }
  if (err) return res.status(400).json({ error: err.message || "Upload failed." });
  res.sendStatus(500);
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const port = process.env.PORT || 3000;
initDb()
  .then(() => app.listen(port, () => console.log(`Over Tunisia running on ${port}`)))
  .catch(err => {
    console.error("Database initialization failed:", err);
    process.exit(1);
  });
