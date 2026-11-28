# PitchBook — UPSA School Pitch Booking System

Responsive pitch booking app with a React/Vite frontend, Express API, and MySQL database.

## Features
- Responsive landing, sign-in, and registration screens
- Separate dashboard, booking, availability, history, notifications, and profile pages
- JWT authentication and MySQL-backed bookings
- Server-side booking validation and active pitch listings
- Admin-only booking review with conflict-aware confirmation and rejection

> The frontend uses the Express API for account creation, sign-in, pitch listings, and bookings. MySQL must be configured and running; API errors are shown in the interface rather than replaced with demo data.

## Requirements
Install Node.js LTS, MySQL Server, and Visual Studio Code.

## Database setup
1. Open MySQL Workbench.
2. Open `database/schema.sql`.
3. Execute the complete script.

## Backend
Open a VS Code terminal:
```powershell
cd backend
npm install
copy .env.example .env
```
Edit `backend/.env` and enter your own MySQL password and a long private JWT secret. Then:
```powershell
npm run dev
```
Keep this terminal running. API health check: `http://localhost:5000/api/health`. The frontend reads the active pitches from `/api/pitches` and loads or submits the signed-in user's bookings through `/api/bookings`.

## Frontend
Open a second VS Code terminal:
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```
Open `http://localhost:5173`.

## Hosting with Railway and Vercel

This setup hosts the Express API and MySQL database on Railway, and the static Vite frontend on Vercel. You will need a GitHub account and accounts on both hosting services.

### 1. Prepare and push the project to GitHub

Create a new, empty GitHub repository. If this folder is not already a local Git repository, initialize it from the project root:

```powershell
git init
```

Then add and inspect the files before committing:

```powershell
git add -A
git status
```

Before committing, confirm `backend/.env` and any other `.env` files are not staged. `.gitignore` excludes environment files, dependencies, and build output. Then commit and push using the repository URL GitHub provides:

```powershell
git commit -m "Prepare PitchBook for hosting"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Never put database passwords, JWT secrets, or local database exports in GitHub.

### 2. Deploy the API and database on Railway

1. Create a Railway project and add a MySQL service.
2. Add a service from the GitHub repository and set its root directory to `/backend`. Use `npm start` as the start command; Railway supplies the listening `PORT`.
3. Make the MySQL service variables available to the backend service. The API accepts Railway's `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, and `MYSQLDATABASE` variables, or the equivalent `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` variables.
4. Set a private, randomly generated `JWT_SECRET`. Set `CLIENT_URL` to the Vercel frontend origin after deploying the frontend. Multiple allowed origins can be comma-separated.
5. Create the application database and run `database/schema.sql` against it. Set `DB_NAME` to that database name if it differs from `MYSQLDATABASE`.
6. Enable a public API domain and verify `https://YOUR-API-DOMAIN/api/health` reports a connected database.

### 3. Deploy the frontend on Vercel

1. Import the same GitHub repository into Vercel.
2. Set the project root directory to `frontend`. Vercel should detect Vite; use `npm run build` and `dist` if prompted.
3. Add the build environment variable `VITE_API_URL=https://YOUR-API-DOMAIN/api`, then deploy.
4. Copy the frontend's production origin (scheme and hostname only) into Railway's `CLIENT_URL`, redeploy the API, and test registration/sign-in and booking flows.

The hosted database starts with the pitch seed rows in `database/schema.sql`; local accounts and bookings are not copied automatically. If you choose to migrate existing records, export and transfer the database securely and only to an account you control.

### Grant administrator access

There is no default admin account. First register the account you want to use, then run this in the Railway MySQL query console against the application database, replacing the email with that account's address:

```sql
UPDATE users
SET role = 'admin'
WHERE email = LOWER(TRIM('YOUR-ACCOUNT-EMAIL'));

SELECT id, name, email, role
FROM users
WHERE email = LOWER(TRIM('YOUR-ACCOUNT-EMAIL'));
```

Confirm the query shows `role = 'admin'`, then sign out of PitchBook and sign back in to refresh your session. The admin account will see **Booking Requests** in the dashboard and can confirm or reject pending requests. Do not grant admin access to an account you do not control.

## Security note
Do not share or commit your `.env` file. Keep production credentials in the hosting provider's secret-variable settings, use HTTPS, and restrict database access to the application. This is a student project and has not undergone a production security review.
