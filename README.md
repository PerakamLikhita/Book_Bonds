# BookBonds

A community book exchange platform where students and readers can buy, sell, swap, and donate books.

## Tech Stack
- **Frontend**: React 19, Vite, Tailwind CSS, React Router, Axios
- **Backend**: Node.js (ES Modules), Express 5, MongoDB (Mongoose), JWT, bcrypt, Helmet, Rate Limit
- **Planned / Integrated**: Cloudinary (book cover uploads), Socket.IO (real-time chat & notifications)

## Project Structure
```text
Book_Bonds-main/
├── Book_Bonds_backend/         # Express + MongoDB REST API
└── Book_Bonds_frontend/
    └── book_bonds/             # React + Vite frontend
```

## Setup

### 1. Backend
```bash
cd Book_Bonds_backend
cp .env.example .env   # then update MONGO_URI and JWT_SECRET
npm install
npm run dev

npm.cmd run dev
```

### 2. Frontend
```bash
cd Book_Bonds_frontend/book_bonds
cp .env.example .env   # defaults to http://localhost:5000/api
npm install
npm run dev
```


