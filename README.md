# CareerNest — Job & Internship Portal

CareerNest is a full-stack recruitment portal built with React, Node.js, Express, MongoDB and Mongoose. It supports three roles: Candidate, Recruiter and Admin.

## Implemented modules

### Candidate
- Register/login/logout with hashed passwords and protected sessions.
- Candidate profile: headline, phone, location, education, experience, skills, bio, portfolio, GitHub and LinkedIn.
- Resume URL and PDF/DOC/DOCX upload (Cloudinary configuration required for file upload).
- Browse/search/filter open jobs and internships by keyword, location, employment type and work mode.
- Apply with a cover letter and optional resume; duplicate applications are prevented by a unique database index.
- Track application statuses and receive notifications when recruiters update them.

### Recruiter
- Separate recruiter account and protected recruiter workspace.
- Company details in recruiter profile.
- Create, edit and delete job/internship listings.
- Specify location, work mode, employment type, skills, eligibility, salary/stipend and deadline.
- View applicants, candidate profile information and submitted resumes.
- Change application status to reviewing, shortlisted, interview, rejected or hired. Candidate notifications are created automatically.

### Admin
- Admin dashboard statistics.
- List and activate/deactivate candidate and recruiter accounts.
- View all job listings and close/reopen or delete listings.
- Candidate listing reports and admin report review/dismissal. Admin accounts are created through a backend script; public registration cannot create an admin.

## Tech stack
- Frontend: React 18, React Router, Vite, Axios
- Backend: Node.js, Express
- Database: MongoDB + Mongoose
- Authentication: JWT in HTTP-only cookie + bcrypt
- Uploads: Multer + Cloudinary (optional for local demo without file uploads)
- API testing: Postman

## Run locally on Windows / VS Code

Requirements: Node.js LTS, npm, and MongoDB local service or MongoDB Atlas.

1. Extract the ZIP and open the `careernest-capstone` folder in VS Code.
2. Create environment files by copying:
   - `backend/.env.example` to `backend/.env`
   - `frontend/.env.example` to `frontend/.env`
3. Set a working MongoDB connection string and a long random JWT secret in `backend/.env`.
4. Open terminal 1:

   ```powershell
   cd backend
   npm install
   npm run dev
   ```

5. Open terminal 2:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

6. Open the Vite URL (normally `http://localhost:5173`). Register one Candidate account and one Recruiter account to test both workflows.

### Backend environment variables

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/job-portal
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

### Frontend environment variables

```env
VITE_API_URL=http://localhost:5000/api
```

### Create an admin account

Do not register an admin through the public registration form. Add these temporary values to `backend/.env`:

```env
ADMIN_NAME=Portal Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=Use-A-Long-Unique-Password
```

Then run:

```powershell
cd backend
npm run admin:create
```

Remove the `ADMIN_PASSWORD` line from `.env` after the admin account is created. Sign in using the admin email/password.

## Main API endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public (candidate/recruiter only) |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Public |
| GET | `/api/auth/me` | Signed-in user |
| PATCH | `/api/auth/profile` | Signed-in user |
| POST | `/api/auth/profile/resume` | Candidate |
| GET | `/api/jobs` | Public, supports filters and pagination |
| GET | `/api/jobs/:id` | Public |
| GET | `/api/jobs/mine` | Recruiter/Admin |
| POST | `/api/jobs` | Recruiter/Admin |
| PATCH/PUT | `/api/jobs/:id` | Owner recruiter/Admin |
| DELETE | `/api/jobs/:id` | Owner recruiter/Admin |
| GET | `/api/jobs/:id/applications` | Owner recruiter/Admin |
| GET | `/api/applications` | Signed-in user |
| POST | `/api/applications` | Candidate |
| PATCH | `/api/applications/:id/status` | Owner recruiter/Admin |
| GET | `/api/applications/notifications` | Signed-in user |
| PATCH | `/api/applications/notifications/:id/read` | Notification owner |
| GET | `/api/admin/overview` | Admin |
| GET | `/api/admin/users` | Admin |
| PATCH | `/api/admin/users/:id/active` | Admin |\n| POST | `/api/reports/jobs/:jobId` | Candidate |\n| GET | `/api/reports` | Admin |\n| PATCH | `/api/reports/:id` | Admin |

## Postman quick test

1. `POST http://localhost:5000/api/auth/register` with JSON:
   ```json
   {"name":"Candidate One","email":"candidate@example.com","password":"StrongPass123","role":"applicant"}
   ```
2. Register a second account with `"role":"recruiter"`.
3. Sign in using `POST /api/auth/login`. Keep Postman's cookie jar enabled; the JWT is stored in an HTTP-only cookie.
4. As recruiter, `POST /api/jobs` with a JSON job payload.
5. As candidate, `GET /api/jobs`, then `POST /api/applications` as multipart form data (`jobId`, `coverLetter`, optional `resume`).
6. As recruiter, `GET /api/jobs/:id/applications`, then `PATCH /api/applications/:applicationId/status` with `{"status":"shortlisted"}`.
7. As candidate, check `GET /api/applications/notifications`.

## Deployment notes
- Deploy backend to Render/Railway and frontend to Vercel.
- Set backend `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` and optional Cloudinary values in the hosting provider's environment settings.
- Set the Vercel frontend root directory to `frontend`. The included `frontend/vercel.json` proxies `/api` requests to the backend; update its destination to your deployed backend URL if needed.
- For production, use HTTPS and set `CLIENT_URL` to the exact deployed frontend origin.
- Never commit `.env`, credentials, MongoDB passwords or Cloudinary secrets.

## Important
The original ZIP contained local `.env` files. They have deliberately not been copied into this cleaned project package. If those files contained real credentials and were ever shared or committed, rotate the MongoDB password, JWT secret and Cloudinary API secret.
