#!/usr/bin/env python3
"""
Simple database initialization script
"""

import os
import sys
from pathlib import Path

# Add the app directory to the Python path
current_dir = Path(__file__).parent
app_dir = current_dir / "app"
sys.path.insert(0, str(app_dir))

try:
    from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, ForeignKey, Boolean
    from sqlalchemy.ext.declarative import declarative_base
    from sqlalchemy.orm import sessionmaker, relationship
    from sqlalchemy.sql import func
    from passlib.context import CryptContext
    
    # Database configuration
    DATABASE_URL = "sqlite:///./tech_chat_coach.db"
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
    Base = declarative_base()
    
    # Password hashing
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    
    def get_password_hash(password: str) -> str:
        return pwd_context.hash(password)
    
    # Models
    class User(Base):
        __tablename__ = "users"
        
        id = Column(Integer, primary_key=True, index=True)
        email = Column(String, unique=True, index=True, nullable=False)
        name = Column(String, nullable=False)
        hashed_password = Column(String, nullable=False)
        is_active = Column(Boolean, default=True)
        created_at = Column(DateTime, server_default=func.now())
        updated_at = Column(DateTime, onupdate=func.now())
        
        chat_sessions = relationship("ChatSession", back_populates="user")
    
    class ChatSession(Base):
        __tablename__ = "chat_sessions"
        
        id = Column(Integer, primary_key=True, index=True)
        user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
        title = Column(String, nullable=False)
        created_at = Column(DateTime, server_default=func.now())
        updated_at = Column(DateTime, onupdate=func.now())
        
        user = relationship("User", back_populates="chat_sessions")
        messages = relationship("ChatMessage", back_populates="chat_session", cascade="all, delete-orphan")
    
    class ChatMessage(Base):
        __tablename__ = "chat_messages"
        
        id = Column(Integer, primary_key=True, index=True)
        chat_session_id = Column(Integer, ForeignKey("chat_sessions.id"), nullable=False)
        content = Column(Text, nullable=False)
        role = Column(String, nullable=False)
        timestamp = Column(DateTime, server_default=func.now())
        
        chat_session = relationship("ChatSession", back_populates="messages")
    
    def init_database():
        """Initialize the database with tables"""
        print("Creating database tables...")
        Base.metadata.create_all(bind=engine)
        print("✅ Database tables created successfully!")
    
    def create_sample_users():
        """Create sample users for testing"""
        print("Creating sample users...")
        
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        db = SessionLocal()
        
        try:
            # Check if users already exist
            existing_users = db.query(User).count()
            if existing_users > 0:
                print("Users already exist, skipping sample user creation.")
                return
            
            # Create sample users
            sample_users = [
                {
                    "email": "john@example.com",
                    "name": "John Doe",
                    "password": "password123"
                },
                {
                    "email": "jane@example.com", 
                    "name": "Jane Smith",
                    "password": "password123"
                },
                {
                    "email": "alex@example.com",
                    "name": "Alex Johnson", 
                    "password": "password123"
                },
                {
                    "email": "sarah@example.com",
                    "name": "Sarah Wilson",
                    "password": "password123"
                },
                {
                    "email": "mike@example.com",
                    "name": "Mike Brown",
                    "password": "password123"
                }
            ]
            
            for user_data in sample_users:
                hashed_password = get_password_hash(user_data["password"])
                user = User(
                    email=user_data["email"],
                    name=user_data["name"],
                    hashed_password=hashed_password
                )
                db.add(user)
            
            db.commit()
            print("✅ Sample users created successfully!")
            print("\nSample login credentials:")
            for user_data in sample_users:
                print(f"  {user_data['email']} / {user_data['password']}")
                
        except Exception as e:
            print(f"❌ Error creating sample users: {e}")
            db.rollback()
        finally:
            db.close()
    
    def main():
        """Main function to initialize the database"""
        print("🚀 Initializing Tech Chat Coach Database...")
        print("=" * 50)
        
        # Create database directory if it doesn't exist
        db_dir = Path(__file__).parent
        db_dir.mkdir(exist_ok=True)
        
        # Initialize database
        init_database()
        
        # Create sample users
        create_sample_users()
        
        print("\n" + "=" * 50)
        print("🎉 Database initialization complete!")
        print(f"Database file: {db_dir}/tech_chat_coach.db")
        print("\nYou can now start the backend server with:")
        print("  cd backend")
        print("  uvicorn app.main:app --reload")
    
    if __name__ == "__main__":
        main()
        
except ImportError as e:
    print(f"Import error: {e}")
    print(f"Current directory: {current_dir}")
    print(f"App directory: {app_dir}")
    print(f"Python path: {sys.path}")
    sys.exit(1) 