#!/usr/bin/env python3
"""
Database initialization script for Tech Chat Coach
Creates the SQLite database and initial tables
"""

import os
import sys
from pathlib import Path

# Add the app directory to the Python path
current_dir = Path(__file__).parent
app_dir = current_dir / "app"
sys.path.insert(0, str(app_dir))

try:
    from database import engine
    from models import Base
    from auth import get_password_hash
    from sqlalchemy.orm import sessionmaker
    from models import User
except ImportError as e:
    print(f"Import error: {e}")
    print(f"Current directory: {current_dir}")
    print(f"App directory: {app_dir}")
    print(f"Python path: {sys.path}")
    sys.exit(1)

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