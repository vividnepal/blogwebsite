// seedAdmin.js — seed the initial admin user into MySQL (database: vnvlogs).
//
// Usage:
//   node seedAdmin.js
//   npm run seed-admin
//
// Required env vars (read from backend/.env via dotenv):
//   ADMIN_NAME       display name of the admin user
//   ADMIN_EMAIL      admin login email (must be unique)
//   ADMIN_PASSWORD   plaintext password (hashed with bcrypt before insert)
//
// Uses the shared mysql2/promise connection pool exported by config/db.js
// (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME — see .env.example), so the
// script participates in the same pool the rest of the app uses rather than
// opening a second one.
//
// Behavior: skips the insert if an admin with the given email already exists,
// otherwise hashes the password with bcrypt and inserts a new row into the
// `users` table with role = 'admin'. Uses parameterized queries throughout
// and always closes the pool before exiting so the process can terminate
// cleanly whether run standalone or from CI.

import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import pool from "./config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, ".env") });

const seedAdmin = async () => {
  const adminName = process.env.ADMIN_NAME;
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminName || !adminEmail || !adminPassword) {
    console.error(
      "Missing ADMIN_NAME, ADMIN_EMAIL, or ADMIN_PASSWORD in backend/.env"
    );
    process.exitCode = 1;
    return;
  }

  try {
    const [existing] = await pool.execute(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [adminEmail]
    );

    if (existing.length) {
      console.log(`Admin already exists for ${adminEmail}; nothing to do.`);
      return;
    }

    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    const [result] = await pool.execute(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
      [adminName, adminEmail, hashedPassword, "admin"]
    );

    console.log(`Admin user created successfully (id: ${result.insertId}).`);
  } catch (error) {
    console.error("Seed admin failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

seedAdmin();
