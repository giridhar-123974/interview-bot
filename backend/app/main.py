import os
import traceback
import time
from typing import List, Literal, Optional, TypedDict
from collections import deque
from datetime import timedelta

from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session
from pydantic import BaseModel
from dotenv import load_dotenv
import google.generativeai as genai

from .database import engine, get_db
from . import models, schemas, auth

# Load environment variables from .env if present
load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "placeholder-key")
ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:8080").split(",") if o.strip()]

# Configure Gemini (only if API key is valid)
if GEMINI_API_KEY and GEMINI_API_KEY != "placeholder-key":
	genai.configure(api_key=GEMINI_API_KEY)
else:
	print("Warning: GEMINI_API_KEY not set. Chat functionality will be limited.")
	GEMINI_API_KEY = None

SYSTEM_INSTRUCTION = (
	"You are an expert technical interview coach. You must only answer questions that are strictly "
	"about interviews (technical, behavioral, system design, career preparation, resume/portfolio). "
	"If a user asks for anything outside interview preparation or job interview practice, politely refuse "
	"and redirect them back to interview-related topics. Be concise, structured, and provide step-by-step "
	"reasoning, sample questions, evaluation rubrics, and brief code examples where applicable."
)

MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")

# Initialize model only if API key is available
model = None
if GEMINI_API_KEY:
	model = genai.GenerativeModel(MODEL_NAME)
# Note: system instructions are passed in the chat session, not at model creation

class HistoryItem(TypedDict):
	role: Literal["user", "assistant"]
	content: str

class ChatRequest(BaseModel):
	message: str
	history: Optional[List[HistoryItem]] = None

class ChatResponse(BaseModel):
	reply: str

# Stack implementation for debugging and error tracing
class DebugStack:
	def __init__(self, max_frames: int = 100, max_errors: int = 50):
		self.frames = deque(maxlen=max_frames)
		self.error_traces = deque(maxlen=max_errors)
	
	def push_frame(self, function_name: str, file_name: str, line_number: int, context: dict = None):
		frame = {
			'function_name': function_name,
			'file_name': file_name,
			'line_number': line_number,
			'timestamp': time.time(),
			'context': context
		}
		self.frames.append(frame)
	
	def add_error_trace(self, error: Exception, severity: str = 'medium', context: dict = None):
		error_trace = {
			'error_id': f"error_{int(time.time())}_{hash(str(error))}",
			'error_message': str(error),
			'stack_trace': traceback.format_exc(),
			'timestamp': time.time(),
			'severity': severity,
			'context': context
		}
		self.error_traces.append(error_trace)
		return error_trace['error_id']
	
	def get_error_traces(self):
		return list(self.error_traces)
	
	def get_stack_trace(self):
		return list(self.frames)

# Global debug stack instance
debug_stack = DebugStack()

# Create database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Interview Coach Backend", version="0.1.0")

# CORS
app.add_middleware(
	CORSMiddleware,
	allow_origins=ALLOWED_ORIGINS or ["*"],
	allow_credentials=True,
	allow_methods=["*"],
	allow_headers=["*"],
)

@app.get("/api/health")
async def health():
	return {"status": "ok"}

# Authentication endpoints
@app.post("/api/auth/register", response_model=schemas.Token)
async def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
	# Check if user already exists
	db_user = db.query(models.User).filter(models.User.email == user.email).first()
	if db_user:
		raise HTTPException(
			status_code=status.HTTP_400_BAD_REQUEST,
			detail="Email already registered"
		)
	
	# Create new user
	hashed_password = auth.get_password_hash(user.password)
	db_user = models.User(
		email=user.email,
		name=user.name,
		hashed_password=hashed_password
	)
	db.add(db_user)
	db.commit()
	db.refresh(db_user)
	
	# Create access token
	access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
	access_token = auth.create_access_token(
		data={"sub": user.email}, expires_delta=access_token_expires
	)
	return {"access_token": access_token, "token_type": "bearer"}

@app.post("/api/auth/login", response_model=schemas.Token)
async def login(user_credentials: schemas.UserLogin, db: Session = Depends(get_db)):
	user = auth.authenticate_user(db, user_credentials.email, user_credentials.password)
	if not user:
		raise HTTPException(
			status_code=status.HTTP_401_UNAUTHORIZED,
			detail="Incorrect email or password",
			headers={"WWW-Authenticate": "Bearer"},
		)
	
	access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
	access_token = auth.create_access_token(
		data={"sub": user.email}, expires_delta=access_token_expires
	)
	return {"access_token": access_token, "token_type": "bearer"}

@app.get("/api/auth/me", response_model=schemas.User)
async def get_current_user_info(current_user: models.User = Depends(auth.get_current_user)):
	return current_user

# Chat session endpoints
@app.post("/api/chat-sessions", response_model=schemas.ChatSession)
async def create_chat_session(
	chat_session: schemas.ChatSessionCreate,
	current_user: models.User = Depends(auth.get_current_user),
	db: Session = Depends(get_db)
):
	db_chat_session = models.ChatSession(
		title=chat_session.title,
		user_id=current_user.id
	)
	db.add(db_chat_session)
	db.commit()
	db.refresh(db_chat_session)
	return db_chat_session

@app.get("/api/chat-sessions", response_model=List[schemas.ChatSession])
async def get_chat_sessions(
	current_user: models.User = Depends(auth.get_current_user),
	db: Session = Depends(get_db)
):
	chat_sessions = db.query(models.ChatSession).filter(
		models.ChatSession.user_id == current_user.id
	).all()
	return chat_sessions

@app.delete("/api/chat-sessions/{chat_session_id}")
async def delete_chat_session(
	chat_session_id: int,
	current_user: models.User = Depends(auth.get_current_user),
	db: Session = Depends(get_db)
):
	chat_session = db.query(models.ChatSession).filter(
		models.ChatSession.id == chat_session_id,
		models.ChatSession.user_id == current_user.id
	).first()
	
	if not chat_session:
		raise HTTPException(status_code=404, detail="Chat session not found")
	
	db.delete(chat_session)
	db.commit()
	return {"message": "Chat session deleted"}

# Chat message endpoints
@app.post("/api/chat-sessions/{chat_session_id}/messages", response_model=schemas.ChatMessage)
async def add_chat_message(
	chat_session_id: int,
	message: schemas.ChatMessageCreate,
	current_user: models.User = Depends(auth.get_current_user),
	db: Session = Depends(get_db)
):
	# Verify chat session belongs to user
	chat_session = db.query(models.ChatSession).filter(
		models.ChatSession.id == chat_session_id,
		models.ChatSession.user_id == current_user.id
	).first()
	
	if not chat_session:
		raise HTTPException(status_code=404, detail="Chat session not found")
	
	db_message = models.ChatMessage(
		chat_session_id=chat_session_id,
		content=message.content,
		role=message.role
	)
	db.add(db_message)
	db.commit()
	db.refresh(db_message)
	return db_message

@app.get("/api/chat-sessions/{chat_session_id}/messages", response_model=List[schemas.ChatMessage])
async def get_chat_messages(
	chat_session_id: int,
	current_user: models.User = Depends(auth.get_current_user),
	db: Session = Depends(get_db)
):
	# Verify chat session belongs to user
	chat_session = db.query(models.ChatSession).filter(
		models.ChatSession.id == chat_session_id,
		models.ChatSession.user_id == current_user.id
	).first()
	
	if not chat_session:
		raise HTTPException(status_code=404, detail="Chat session not found")
	
	messages = db.query(models.ChatMessage).filter(
		models.ChatMessage.chat_session_id == chat_session_id
	).order_by(models.ChatMessage.timestamp).all()
	return messages

@app.post("/api/chat", response_model=ChatResponse)
async def chat(
	req: ChatRequest,
	chat_session_id: int,
	current_user: models.User = Depends(auth.get_current_user),
	db: Session = Depends(get_db)
):
	# Push frame to debug stack
	debug_stack.push_frame("chat", "main.py", 1, {"message_length": len(req.message) if req.message else 0})
	
	user_message = (req.message or "").strip()
	if not user_message:
		error = HTTPException(status_code=400, detail="message is required")
		debug_stack.add_error_trace(error, "medium", {"user_message": user_message})
		raise error

	# Verify chat session belongs to user
	chat_session = db.query(models.ChatSession).filter(
		models.ChatSession.id == chat_session_id,
		models.ChatSession.user_id == current_user.id
	).first()
	
	if not chat_session:
		raise HTTPException(status_code=404, detail="Chat session not found")

	# Store user message in database
	db_user_message = models.ChatMessage(
		chat_session_id=chat_session_id,
		content=user_message,
		role="user"
	)
	db.add(db_user_message)
	db.commit()

	# Get chat history from database
	db_messages = db.query(models.ChatMessage).filter(
		models.ChatMessage.chat_session_id == chat_session_id
	).order_by(models.ChatMessage.timestamp).all()

	# Prepare history for Gemini chat
	history = []
	for msg in db_messages:
		role = "user" if msg.role == "user" else "model"
		history.append({"role": role, "parts": [{"text": msg.content}]})

	try:
		if not model:
			# Return a placeholder response if Gemini is not configured
			text = "I'm here to help with interview preparation! However, the AI service is not currently configured. Please ask an interview-related question and I'll provide a helpful response."
		else:
			# Start chat and send system instruction as first message
			chat_session_gemini = model.start_chat(history=history)
			
			# Send system instruction first, then user message
			chat_session_gemini.send_message(SYSTEM_INSTRUCTION)
			resp = chat_session_gemini.send_message(user_message)
			
			text = getattr(resp, "text", None) or (resp.candidates[0].content.parts[0].text if getattr(resp, "candidates", None) else "")
			text = text.strip() or "I'm here to help with interview preparation. Please ask an interview-related question."
		
		# Store AI response in database
		db_ai_message = models.ChatMessage(
			chat_session_id=chat_session_id,
			content=text,
			role="assistant"
		)
		db.add(db_ai_message)
		db.commit()
		
		return ChatResponse(reply=text)
	except Exception as e:
		# Log error with stack trace
		error_id = debug_stack.add_error_trace(e, "high", {
			"user_message": user_message,
			"history_length": len(history),
			"model_name": MODEL_NAME
		})
		raise HTTPException(status_code=500, detail=f"Gemini error: {e} (Error ID: {error_id})")

@app.get("/api/debug/stack")
async def get_debug_stack():
	"""Endpoint to retrieve debug stack information"""
	return {
		"stack_trace": debug_stack.get_stack_trace(),
		"error_traces": debug_stack.get_error_traces()
	}

# Uvicorn entrypoint: uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload 