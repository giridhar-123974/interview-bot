# 🚀 Quick Start Guide - Tech Chat Coach

## One Command Setup

Simply run this command to start both frontend and backend servers:

```bash
npm run dev
```

This will:
1. ✅ Set up the Python virtual environment
2. ✅ Install backend dependencies
3. ✅ Initialize the database with sample users
4. ✅ Start the backend server (port 8000)
5. ✅ Start the frontend server (port 8080)

## 🎯 What You Get

- **Frontend**: React + TypeScript + Tailwind CSS (http://localhost:8080)
- **Backend**: FastAPI + SQLite Database (http://localhost:8000)
- **Database**: SQLite with user authentication and chat history
- **AI Integration**: Ready for Gemini API (optional)

## 🔐 Test Accounts

Use these accounts to login:

| Email | Password |
|-------|----------|
| `john@example.com` | `password123` |
| `jane@example.com` | `password123` |
| `alex@example.com` | `password123` |
| `sarah@example.com` | `password123` |
| `mike@example.com` | `password123` |

## 📁 Available Scripts

```bash
# Start both servers (recommended)
npm run dev

# Start only frontend
npm run dev:frontend-only

# Start only backend
npm run dev:backend

# Initialize database only
npm run db:init

# Quick start (skip setup)
npm run dev:start
```

## 🔧 Manual Setup (if needed)

### Backend Setup
```bash
cd backend
.venv\Scripts\activate
pip install -r requirements.txt
python simple_init.py
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Frontend Setup
```bash
npm install
npm run dev:frontend-only
```

## 🌐 Access Points

- **Frontend**: http://localhost:8080
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

## 🗄️ Database Features

- ✅ User registration and login
- ✅ Secure password hashing (bcrypt)
- ✅ JWT token authentication
- ✅ Chat session management
- ✅ Complete message history
- ✅ User data isolation

## 🛠️ Development

The application includes:
- **Queue (FIFO)**: Message flow management
- **String Manipulation**: Text processing utilities
- **Graph Traversal (BFS)**: Dialogue path modeling
- **Stack (Debugging)**: Error tracing
- **Arrays/Lists**: Data storage throughout

## 🚨 Troubleshooting

### If backend fails to start:
1. Make sure Python 3.x is installed
2. Run `npm run db:init` to initialize database
3. Check if port 8000 is available

### If frontend can't connect to backend:
1. Ensure backend is running on port 8000
2. Check browser console for CORS errors
3. Verify proxy settings in `vite.config.ts`

### Database issues:
1. Run `npm run db:init` to recreate database
2. Check `backend/tech_chat_coach.db` exists
3. Verify SQLite is working

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Chat Sessions
- `GET /api/chat-sessions` - List user sessions
- `POST /api/chat-sessions` - Create new session
- `DELETE /api/chat-sessions/{id}` - Delete session

### Messages
- `GET /api/chat-sessions/{id}/messages` - Get messages
- `POST /api/chat?chat_session_id={id}` - Send message

## 🎉 Ready to Use!

Your Tech Chat Coach application is now running with:
- ✅ Complete database backend
- ✅ User authentication system
- ✅ Chat history storage
- ✅ Modern React frontend
- ✅ All programming concepts implemented

Happy coding! 🚀 