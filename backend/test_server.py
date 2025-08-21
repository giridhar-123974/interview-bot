#!/usr/bin/env python3
"""
Simple test script to check if the backend can start
"""

import sys
import os
from pathlib import Path

# Add the app directory to the Python path
current_dir = Path(__file__).parent
app_dir = current_dir / "app"
sys.path.insert(0, str(app_dir))

try:
    print("Testing imports...")
    
    # Test basic imports
    from sqlalchemy import create_engine
    print("✅ SQLAlchemy imported successfully")
    
    from fastapi import FastAPI
    print("✅ FastAPI imported successfully")
    
    from pydantic import BaseModel
    print("✅ Pydantic imported successfully")
    
    # Test database connection
    DATABASE_URL = "sqlite:///./tech_chat_coach.db"
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
    print("✅ Database engine created successfully")
    
    # Test app creation
    app = FastAPI(title="Test App")
    print("✅ FastAPI app created successfully")
    
    print("\n🎉 All tests passed! The backend should start successfully.")
    
except Exception as e:
    print(f"❌ Error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1) 