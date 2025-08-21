# Database Implementation for Tech Chat Coach

This document outlines the database implementation for storing user data, chat sessions, and message history.

## Database Technology

**SQLite** with **SQLAlchemy ORM**

- **Why SQLite**: Lightweight, file-based, no server setup required
- **Perfect for**: Development, small to medium applications
- **Database file**: `backend/tech_chat_coach.db`

## Database Schema

### 1. Users Table
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    email VARCHAR UNIQUE NOT NULL,
    name VARCHAR NOT NULL,
    hashed_password VARCHAR NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP
);
```

**Purpose**: Store user authentication data (email, name, password)

### 2. Chat Sessions Table
```sql
CREATE TABLE chat_sessions (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL,
    title VARCHAR NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**Purpose**: Store chat conversation sessions for each user

### 3. Chat Messages Table
```sql
CREATE TABLE chat_messages (
    id INTEGER PRIMARY KEY,
    chat_session_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    role VARCHAR NOT NULL, -- 'user' or 'assistant'
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chat_session_id) REFERENCES chat_sessions(id)
);
```

**Purpose**: Store individual messages within chat sessions

## Features Implemented

### ✅ **User Authentication**
- **Registration**: `/api/auth/register` - Create new user accounts
- **Login**: `/api/auth/login` - Authenticate users with JWT tokens
- **Password Security**: Bcrypt hashing for secure password storage
- **JWT Tokens**: Secure authentication with token expiration

### ✅ **Chat Session Management**
- **Create Sessions**: `/api/chat-sessions` - Start new conversations
- **List Sessions**: `/api/chat-sessions` - Get user's chat history
- **Delete Sessions**: `/api/chat-sessions/{id}` - Remove conversations

### ✅ **Message Storage**
- **Store Messages**: All user and AI messages saved to database
- **Message History**: Complete conversation history retrieval
- **Real-time Updates**: Messages stored immediately during chat

### ✅ **Data Relationships**
- **User → Chat Sessions**: One-to-many relationship
- **Chat Session → Messages**: One-to-many relationship
- **Cascade Deletes**: Deleting sessions removes all messages

## API Endpoints

### Authentication
```
POST /api/auth/register    - Register new user
POST /api/auth/login       - Login user
GET  /api/auth/me          - Get current user info
```

### Chat Sessions
```
POST   /api/chat-sessions              - Create new session
GET    /api/chat-sessions              - List user sessions
DELETE /api/chat-sessions/{id}         - Delete session
```

### Chat Messages
```
POST /api/chat-sessions/{id}/messages  - Add message to session
GET  /api/chat-sessions/{id}/messages  - Get session messages
POST /api/chat?chat_session_id={id}    - Send message to AI
```

## Setup Instructions

### 1. Install Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 2. Initialize Database
```bash
cd backend
python init_db.py
```

This will:
- Create the SQLite database file
- Create all tables
- Add sample users for testing

### 3. Start Backend Server
```bash
cd backend
uvicorn app.main:app --reload
```

### 4. Sample Users Created
The initialization script creates these test accounts:
- `john@example.com` / `password123`
- `jane@example.com` / `password123`
- `alex@example.com` / `password123`
- `sarah@example.com` / `password123`
- `mike@example.com` / `password123`

## Security Features

### 🔐 **Password Security**
- **Bcrypt Hashing**: Passwords never stored in plain text
- **Salt Generation**: Automatic salt for each password
- **Verification**: Secure password comparison

### 🔑 **JWT Authentication**
- **Token Expiration**: 30-minute access tokens
- **Secure Headers**: Bearer token authentication
- **User Validation**: Token verification on each request

### 🛡️ **Data Protection**
- **User Isolation**: Users can only access their own data
- **Session Validation**: Chat sessions belong to authenticated users
- **Input Validation**: Pydantic schemas for data validation

## Database Operations

### Creating a User
```python
hashed_password = get_password_hash(password)
user = User(email=email, name=name, hashed_password=hashed_password)
db.add(user)
db.commit()
```

### Creating a Chat Session
```python
session = ChatSession(title=title, user_id=current_user.id)
db.add(session)
db.commit()
```

### Storing Messages
```python
message = ChatMessage(
    chat_session_id=session_id,
    content=content,
    role=role  # 'user' or 'assistant'
)
db.add(message)
db.commit()
```

### Retrieving Chat History
```python
messages = db.query(ChatMessage).filter(
    ChatMessage.chat_session_id == session_id
).order_by(ChatMessage.timestamp).all()
```

## Benefits of This Implementation

### 📊 **Data Persistence**
- All conversations saved permanently
- User accounts and preferences stored
- No data loss on application restart

### 🔄 **Scalability**
- Easy to migrate to PostgreSQL for production
- Modular database layer
- Efficient querying with SQLAlchemy

### 🛠️ **Development Friendly**
- SQLite for easy development setup
- Sample data for testing
- Clear API documentation

### 🔒 **Security**
- Secure password storage
- JWT token authentication
- User data isolation

## Future Enhancements

### Potential Improvements
1. **PostgreSQL Migration**: For production deployment
2. **Message Encryption**: End-to-end encryption for messages
3. **User Preferences**: Store user settings and preferences
4. **Analytics**: Track usage patterns and conversation metrics
5. **Backup System**: Automated database backups

### Production Considerations
1. **Environment Variables**: Move secrets to environment variables
2. **Database Migrations**: Use Alembic for schema changes
3. **Connection Pooling**: Optimize database connections
4. **Monitoring**: Add database performance monitoring

## File Structure

```
backend/
├── app/
│   ├── database.py      # Database configuration
│   ├── models.py        # SQLAlchemy models
│   ├── schemas.py       # Pydantic schemas
│   ├── auth.py          # Authentication utilities
│   └── main.py          # FastAPI application
├── init_db.py           # Database initialization script
├── requirements.txt     # Python dependencies
└── tech_chat_coach.db   # SQLite database file
```

The database implementation provides a robust foundation for user management and chat history storage, with security best practices and scalability in mind. 