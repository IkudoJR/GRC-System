# Running guide

## First time

You need [Node.js](https://nodejs.org) 22 or later. Run these commands in the project folder.

1. **Install the packages**

   ```powershell
   npm install
   ```

2. **Make the settings file.** Copy `.env.example` to `.env`:

   ```powershell
   copy .env.example .env
   ```

   Then make a random secret and paste it as `SESSION_SECRET`:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Start the database.** This runs a small local PostgreSQL. Leave its window open and use a second window for the next steps:

   ```powershell
   npm run db:start
   ```

   To use your own PostgreSQL, skip this step and change `DATABASE_URL` in `.env`.

4. **Create the tables and load the demo data**

   ```powershell
   npm run db:push
   npm run db:generate
   npm run seed
   ```

   The seed shows the passwords of two accounts, **once**: `admin` (full access) and `analyst` (can add and change records, but not delete them). To choose the passwords yourself, set `SEED_ADMIN_PASSWORD` and `SEED_ANALYST_PASSWORD` in `.env` first.

5. **Start the app** and open http://localhost:3000

   ```powershell
   npm run dev
   ```

## After that (Windows)

| File | What it does |
|---|---|
| `run.bat` | Starts the database and the app |
| `stop.bat` | Stops the database. Close the other window to stop the app |
| `reset-db.bat` | **Deletes all data** and loads the demo data again. It asks first |

## Coming from version 1

Version 2 has a different risk table, so the old data cannot be reused. It uses a separate database, called `grc`, and leaves the old one as it is. Version 1 is still available under the tag `v1.0`.

## Tests

```powershell
npm test
```

This checks the risk matrix, the rules and the warnings. To test the API too, set `TEST_DATABASE_URL` to an empty database.

## Problems

| Problem | Fix |
|---|---|
| `SESSION_SECRET is missing or too short` | Add a secret of at least 32 characters to `.env` |
| Database connection error | Run `npm run db:start`, and check `DATABASE_URL` in `.env` |
| Port 3000 is already in use | Add `PORT=3001` to `.env` |
| `Cannot find module ... generated/prisma` | Run `npm run db:generate` |
| Forgot the passwords | An administrator can set a new one for a user. If the administrator password is lost, use `reset-db.bat` (this deletes the data) |
