# BookBonds

**Live Demo:** [https://book-bonds-delta.vercel.app/](https://book-bonds-delta.vercel.app/)


**Backend API:** https://book-bonds-backend.onrender.com/


A community-driven book exchange platform where students and readers can buy, sell, swap, and donate books. BookBonds aims to make books more accessible while encouraging reuse and knowledge sharing.



## Tech Stack

**Frontend**
- React 19
- Vite
- Tailwind CSS
- React Router
- Axios

**Backend**
- Node.js
- Express 5
- MongoDB with Mongoose
- JWT Authentication
- bcrypt
- Helmet
- Express Rate Limit

**Additional Technologies**
- Cloudinary – Book cover and image uploads
- Socket.IO – Real-time chat and notifications

## Project Structure

```text
Book_Bonds/
├── Book_Bonds_backend/          # Express + MongoDB REST API
└── Book_Bonds_frontend/
    └── book_bonds/              # React + Vite frontend
```

## Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- MongoDB Atlas account or a local MongoDB instance

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/PerakamLikhita/Book_Bonds.git
cd Book_Bonds
```

### 2. Backend Setup

```bash
cd Book_Bonds_backend
npm install
```

Create a `.env` file using the example:

```bash
cp .env.example .env
```

Configure the required environment variables in `.env`, including your MongoDB connection URI and JWT secret.

Start the backend:

```bash
npm run dev

npm.cmd run dev
```

The backend runs on `http://localhost:5000` by default, if configured to use that port.

### 3. Frontend Setup

Open a new terminal:

```bash
cd Book_Bonds_frontend/book_bonds
npm install
```

Create your frontend environment file:

```bash
cp .env.example .env
```

Configure the backend API URL:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev

npm.cmd run dev
```

## Environment Variables

Keep your actual `.env` files private. Never commit database credentials, API secrets, or authentication secrets to GitHub.

Refer to the `.env.example` files in the backend and frontend folders for the required variable names.

## Contributing

Contributions and suggestions are welcome. Feel free to fork the repository and submit a pull request.

## Repository

[GitHub – BookBonds](https://github.com/PerakamLikhita/Book_Bonds)