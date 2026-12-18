# Student Management System

A full-stack Student Management System built with React, Vite, Node.js, Express, and MongoDB.

## Features

- User registration and login with JWT stored in an HTTP-only cookie
- Role-based access: Admin, Teacher, and Student
- Admin and Teacher: add, view, edit, and delete student records
- Search students by name and filter by course
- Client-side pagination (5 records per page)
- Admin: view registered users and manage user roles
- Student users have dashboard-only access

## Project structure

- `frontend/` — React application
- `backend/` — Express API, MongoDB models, controllers, routes, and middleware

## Requirements

- Node.js (recommended: Node.js 20.19+ or 22.12+)
- MongoDB running locally, or a MongoDB connection string

## Setup

### 1. Backend

Open PowerShell in the `backend` folder:

```powershell
npm install
Copy-Item .env.example .env
notepad .env
npm start
```

Set `MONGO_URI` to your MongoDB connection string and replace `JWT_SECRET` with a long random secret. Keep `.env` private; never upload it to GitHub or share it publicly.

Backend runs on `http://localhost:5000`.

### 2. Frontend

Open a second PowerShell window in the `frontend` folder:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Frontend API URL defaults to `http://localhost:5000`. Vite normally starts at `http://localhost:5173`.

## Important notes

- The backend allows the local Vite origins `5173`, `5174`, `5176`, and `5182`.
- Admin user management is mounted at `/users` and is restricted to authenticated admins.
- Existing MongoDB data is not included in this project ZIP. The application connects to the database configured in `backend/.env`.
- Do not share real `.env` files, passwords, JWT secrets, or database credentials.
