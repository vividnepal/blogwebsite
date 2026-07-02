# MySQL Migration Checklist — VN Vlogs backend

Target: migrate the backend fully off Mongoose/Sequelize and onto **MySQL**
(database `vnvlogs`) using the **native `mysql2` package** with connection
pooling (`mysql2/promise` `createPool` + `pool.execute` / `pool.query` with
parameterized queries). **No ORM.**

> **Current status:** the runtime data path is already on `mysql2` — `config/db.js`,
> `initDb.js`, `server.js`, all controllers, and `middleware/authMiddleware.js`
> use the native pool. `seedAdmin.js` now reuses that shared pool instead of the
> Mongoose pattern it might otherwise have followed, with a proper `pool.end()`
> on completion. The remaining work is deleting three orphaned ORM model files.

All paths below are relative to the repo root (`vnvlogs/backend/`).

---

## 1. Inventory of files referencing an ORM

### Already on native `mysql2` (no action needed)
- `config/db.js` — `mysql2/promise` `createPool`, default-exports the pool. **DONE**
- `initDb.js` — creates `users`, `posts`, `enquiries` tables + indexes via the pool. **DONE**
- `seedAdmin.js` — uses the shared pool, parameterized `execute`, closes the pool in `finally`. **DONE**
- `controllers/authController.js` — native `pool.query`. **DONE**
- `controllers/postController.js` — native `pool.query`. **DONE**
- `controllers/enquiryController.js` — native `pool.query`. **DONE**
- `controllers/dashboardController.js` — native `pool.query`. **DONE**
- `middleware/authMiddleware.js` — native `pool.query` (token → user lookup). **DONE**
- `server.js` — imports the pool, health-check query. **DONE**

### Still referencing an ORM — to be removed
- `models/User.js` — **Mongoose** (`import mongoose from "mongoose"`, `mongoose.Schema`, `mongoose.model`). Not imported by any controller/route/server file — orphaned. Superseded by the `users` table.
- `models/Post.js` — **Sequelize** (`import { DataTypes } from "sequelize"`, `sequelize.define`). Imports `{ sequelize }` from `config/db.js`, which only default-exports the mysql2 pool — **this import is broken and would throw if ever executed.** Orphaned; superseded by `postController.js`.
- `models/Enquiry.js` — **Sequelize**, same broken `{ sequelize }` import. Orphaned; superseded by `enquiryController.js`.

Verify these are unused before deleting:
```bash
grep -rn "models/User\|models/Post\|models/Enquiry" vnvlogs/backend --include=*.js | grep -v node_modules
# expect: no matches outside the models/ folder itself
```

### Config / dependency files
- `.env` — already MySQL-oriented (`DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME=vnvlogs`, `JWT_SECRET`, `ADMIN_*`); **no `MONGO_URI`**. No changes needed.
- `.env.example` — added in this change, mirrors `.env` keys with placeholder values.
- `package.json` — already lists `mysql2` (`^3.11.0`) and `dotenv`; **no `mongoose`, no `sequelize`** dependency. No changes needed here, but see §2 for a guard against ever re-adding `sequelize` (it's imported by two files despite not being installed).
- `schema.sql` — added: standalone DDL reference matching `initDb.js`, usable via the `mysql` CLI directly.

---

## 2. package.json — mongoose/sequelize removal

- [x] `mongoose` absent from dependencies — nothing to remove.
- [x] `sequelize` absent from dependencies (even though two model files import it — see §1; this is why those files would crash if executed).
- [x] `mysql2` present (`^3.11.0`).
- [x] `dotenv` present (`^16.4.5`).
- [x] `"seed-admin": "node seedAdmin.js"` and `"init-db": "node initDb.js"` scripts already present.

No `npm install`/`npm remove` action is required for dependencies; only file deletions in §3.

---

## 3. Delete the orphaned ORM model files

Since equivalent logic already lives in `initDb.js` (schema) and the
controllers (queries), the safest path is deleting the dead files rather than
converting them:

- [ ] Delete `models/User.js` after confirming §6 verification passes.
- [ ] Delete `models/Post.js` after confirming §6 verification passes.
- [ ] Delete `models/Enquiry.js` after confirming §6 verification passes.
- [ ] If the `models/` directory becomes empty, remove it too.

Field mapping already implemented (Mongoose/Sequelize field → MySQL column),
kept here for reference: `name→name`, `email→email (UNIQUE)`, `password→password`,
`role→role ENUM('user','admin')`, `isActive→is_active`, `timestamps→created_at/updated_at`;
Post `coverImage→cover_image`, `videoUrl→video_url`, `tags (array)→tags TEXT`,
`authorId→author_id (FK → users.id)`.

---

## 4. Connection/init file — pool hardening

`config/db.js` is already a `mysql2/promise` pool. Recommended hardening (not
yet applied — add if you want graceful shutdown on deploy/restart):

```js
// in server.js, alongside the existing pool import
import pool from "./config/db.js";

const shutdown = async () => {
  try {
    await pool.end();
  } finally {
    process.exit(0);
  }
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
```

### Environment variables
- [x] `.env` has no `MONGO_URI` / `MONGODB_URI`.
- [x] `.env` has `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=vnvlogs`.
- [x] `.env.example` added with the same keys.

---

## 5. Routes/controllers calling Mongoose/Sequelize methods

None found. All controllers and middleware already use native `pool.query`/
`pool.execute`. Confirmed files:

- [x] `controllers/authController.js`
- [x] `controllers/postController.js`
- [x] `controllers/enquiryController.js`
- [x] `controllers/dashboardController.js`
- [x] `middleware/authMiddleware.js`
- [x] `routes/*.js` (thin route wiring only, no direct DB calls)

For any new controller code, use `pool.execute('... ?', [params])` with
parameterized queries — never string-concatenated SQL.

---

## 6. Verification steps

1. **Apply the schema:**
   ```bash
   cd vnvlogs/backend
   npm run init-db
   # or: mysql -u root -p vnvlogs < schema.sql
   ```
2. **Seed the admin and confirm a row is inserted:**
   ```bash
   npm run seed-admin
   mysql -u root -p vnvlogs -e "SELECT id, name, email, role FROM users;"
   ```
   Expect one admin row. Re-running `npm run seed-admin` should print
   "Admin already exists…" and insert nothing.
3. **Smoke-test the API:**
   ```bash
   npm run dev
   curl http://localhost:5001/
   # then POST /api/auth/login with the seeded admin credentials
   ```
4. **Confirm zero remaining ORM references** (run after deleting the model
   files in §3):
   ```bash
   grep -ril mongoose vnvlogs --exclude-dir=node_modules   # expect: no output
   grep -ril sequelize vnvlogs --exclude-dir=node_modules  # expect: no output
   ```
   Today this will still match the three `models/*.js` files — expected until
   they're deleted.

---

## 7. Rollback note

Before deleting `models/User.js`, `models/Post.js`, or `models/Enquiry.js`,
snapshot the current state so it can be restored if needed:
```bash
git tag pre-mysql-cleanup
# or
git branch backup/pre-mysql-cleanup
```
Do not delete those files until the verification steps in §6 pass against the
live `vnvlogs` MySQL database.
