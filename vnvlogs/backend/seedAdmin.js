import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import pool from "./config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.join(__dirname, ".env");

const result = dotenv.config({ path: envPath });

console.log("dotenv path:", envPath);
console.log("dotenv error:", result.error ? result.error.message : "none");
console.log("dotenv parsed keys:", result.parsed ? Object.keys(result.parsed) : "none");

const seedAdmin = async () => {
  try {
    const adminName = process.env.ADMIN_NAME;
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    console.log("ADMIN_NAME:", adminName);
    console.log("ADMIN_EMAIL:", adminEmail);
    console.log("ADMIN_PASSWORD type:", typeof adminPassword);
    console.log("ADMIN_PASSWORD exists:", !!adminPassword);

    if (!adminName || !adminEmail || !adminPassword) {
      throw new Error("Missing ADMIN_NAME, ADMIN_EMAIL, or ADMIN_PASSWORD in backend/.env");
    }

    const [existing] = await pool.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [adminEmail]
    );

    if (existing.length) {
      console.log("Admin already exists");
      process.exit(0);
    }

    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    await pool.query(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
      [adminName, adminEmail, hashedPassword, "admin"]
    );

    console.log("Admin user created successfully");
    process.exit(0);
  } catch (error) {
    console.error("Seed admin failed:", error.message);
    process.exit(1);
  }
};

seedAdmin();