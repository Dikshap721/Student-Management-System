# Student Management System

A full-stack web application designed to manage students, academic records, profiles, and documents through role-based access.

## Technology Stack

- **Frontend:** React, Vite, JavaScript, CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB
- **Authentication:** JWT, HTTP-only cookies

## Key Features

### 1. Authentication and Role-Based Access
- Secure user login.
- JWT-based authentication.
- Three user roles: Admin, Teacher, and Student.
- Role-based access to application features.

### 2. Admin and Teacher Dashboard
- Add, view, update, and delete student academic records.
- Search and filter student records.
- Manage registered users and roles.
- View student-submitted profiles.
- Review uploaded documents.
- Approve or reject documents and provide remarks.

### 3. Student Dashboard
- View and update personal profile information.
- Upload required documents.
- Track document verification status.
- View verification remarks.
- View academic records linked to their account.
- Students cannot modify official academic records.

## Student Profile and Document Workflow

1. Student logs in and completes their personal profile.
2. Student uploads the required documents.
3. Uploaded documents are submitted for verification.
4. Admin or Teacher reviews the submitted documents.
5. Admin or Teacher approves or rejects documents and can provide remarks.
6. Student can view the updated verification status.

## Project Structure

```text
Student-Management-System/
├── backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── dev.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   └── package.json
│
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB running locally

### 1. Clone the Repository

```bash
git clone https://github.com/Dikshap721/Student-Management-System.git
cd Student-Management-System
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create your local environment file:

```bash
Copy-Item .env.example .env
```

Configure the values in `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/studentDB
JWT_SECRET=your_own_long_random_secret
```

Generate a strong, unique JWT secret before running the application.

Start the backend:

```bash
npm start
```

Backend URL: `http://localhost:5000`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Security Notes

- Never upload `.env` files or real credentials to GitHub.
- Keep JWT secrets private.
- Use `.env.example` as a configuration template.
- Students can update their own profile but cannot edit official academic records.
- Official academic records are managed by Admin or Teacher.

## Author

Developed as a full-stack Student Management System project.

## Repository

[View Source Code on GitHub](https://github.com/Dikshap721/Student-Management-System)


