import { globalMessageQueue } from './queue';
import { globalDebugStack, logError, captureStackTrace } from './stack';
import { cleanText, formatText, validateText } from './string-utils';

export type ChatMessage = {
	id: string;
	content: string;
	role: 'user' | 'assistant';
	timestamp: string;
};

// Authentication types
export interface User {
	id: number;
	email: string;
	name: string;
	is_active: boolean;
	created_at: string;
}

export interface ChatSession {
	id: number;
	title: string;
	user_id: number;
	created_at: string;
	updated_at?: string;
}

export interface LoginCredentials {
	email: string;
	password: string;
}

export interface RegisterData {
	name: string;
	email: string;
	password: string;
}

// Get auth token from localStorage
function getAuthToken(): string | null {
	const auth = localStorage.getItem('auth');
	if (auth) {
		const authData = JSON.parse(auth);
		return authData.token;
	}
	return null;
}

// Set auth token in localStorage
function setAuthToken(token: string, user: User): void {
	localStorage.setItem('auth', JSON.stringify({
		token,
		user,
		isAuthenticated: true
	}));
}

// Clear auth token
export function clearAuth(): void {
	localStorage.removeItem('auth');
}

// Authentication API calls
export async function login(credentials: LoginCredentials): Promise<{ token: string; user: User }> {
	try {
		const res = await fetch('/api/auth/login', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(credentials)
		});

		if (!res.ok) {
			let errorMessage = 'Login failed';
			try {
				const data = await res.json();
				errorMessage = data.detail || errorMessage;
			} catch (e) {
				// If JSON parsing fails, use status text
				errorMessage = res.statusText || errorMessage;
			}
			throw new Error(errorMessage);
		}

		const { access_token } = await res.json();
		
		// Get user info
		const userRes = await fetch('/api/auth/me', {
			headers: { 'Authorization': `Bearer ${access_token}` }
		});
		
		if (!userRes.ok) {
			throw new Error('Failed to get user info');
		}

		const user = await userRes.json();
		setAuthToken(access_token, user);
		
		return { token: access_token, user };
	} catch (error) {
		if (error instanceof TypeError && error.message.includes('fetch')) {
			throw new Error('Cannot connect to server. Please make sure the backend is running.');
		}
		throw error;
	}
}

export async function register(data: RegisterData): Promise<{ token: string; user: User }> {
	try {
		const res = await fetch('/api/auth/register', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(data)
		});

		if (!res.ok) {
			let errorMessage = 'Registration failed';
			try {
				const data = await res.json();
				errorMessage = data.detail || errorMessage;
			} catch (e) {
				// If JSON parsing fails, use status text
				errorMessage = res.statusText || errorMessage;
			}
			throw new Error(errorMessage);
		}

		const { access_token } = await res.json();
		
		// Get user info
		const userRes = await fetch('/api/auth/me', {
			headers: { 'Authorization': `Bearer ${access_token}` }
		});
		
		if (!userRes.ok) {
			throw new Error('Failed to get user info');
		}

		const user = await userRes.json();
		setAuthToken(access_token, user);
		
		return { token: access_token, user };
	} catch (error) {
		if (error instanceof TypeError && error.message.includes('fetch')) {
			throw new Error('Cannot connect to server. Please make sure the backend is running.');
		}
		throw error;
	}
}

export async function getCurrentUser(): Promise<User | null> {
	const token = getAuthToken();
	if (!token) return null;

	const res = await fetch('/api/auth/me', {
		headers: { 'Authorization': `Bearer ${token}` }
	});

	if (!res.ok) {
		clearAuth();
		return null;
	}

	return await res.json();
}

// Chat session API calls
export async function createChatSession(title: string): Promise<ChatSession> {
	const token = getAuthToken();
	if (!token) throw new Error('Not authenticated');

	const res = await fetch('/api/chat-sessions', {
		method: 'POST',
		headers: { 
			'Content-Type': 'application/json',
			'Authorization': `Bearer ${token}`
		},
		body: JSON.stringify({ title })
	});

	if (!res.ok) {
		const data = await res.json();
		throw new Error(data.detail || 'Failed to create chat session');
	}

	return await res.json();
}

export async function getChatSessions(): Promise<ChatSession[]> {
	const token = getAuthToken();
	if (!token) throw new Error('Not authenticated');

	const res = await fetch('/api/chat-sessions', {
		headers: { 'Authorization': `Bearer ${token}` }
	});

	if (!res.ok) {
		const data = await res.json();
		throw new Error(data.detail || 'Failed to get chat sessions');
	}

	return await res.json();
}

export async function deleteChatSession(sessionId: number): Promise<void> {
	const token = getAuthToken();
	if (!token) throw new Error('Not authenticated');

	const res = await fetch(`/api/chat-sessions/${sessionId}`, {
		method: 'DELETE',
		headers: { 'Authorization': `Bearer ${token}` }
	});

	if (!res.ok) {
		const data = await res.json();
		throw new Error(data.detail || 'Failed to delete chat session');
	}
}

export async function getChatMessages(sessionId: number): Promise<ChatMessage[]> {
	const token = getAuthToken();
	if (!token) throw new Error('Not authenticated');

	const res = await fetch(`/api/chat-sessions/${sessionId}/messages`, {
		headers: { 'Authorization': `Bearer ${token}` }
	});

	if (!res.ok) {
		const data = await res.json();
		throw new Error(data.detail || 'Failed to get chat messages');
	}

	const messages = await res.json();
	return messages.map((msg: any) => ({
		id: msg.id.toString(),
		content: msg.content,
		role: msg.role,
		timestamp: new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
	}));
}

// Updated chat message function
export async function sendInterviewMessage(message: string, chatSessionId: number) {
	// Capture stack trace for debugging
	captureStackTrace('sendInterviewMessage', 'api.ts', 1, 1, { message, chatSessionId });

	// Clean and validate input message
	const cleanedMessage = cleanText(message, {
		removeExtraSpaces: true,
		normalizePunctuation: true,
		maxLength: 2000
	});

	const validation = validateText(cleanedMessage, 1, 2000);
	if (!validation.isValid) {
		const error = new Error(`Invalid message: ${validation.errors.join(', ')}`);
		logError(error, 'medium', { originalMessage: message, cleanedMessage });
		throw error;
	}

	// Add message to queue for FIFO processing
	const queueId = globalMessageQueue.enqueue({
		message: cleanedMessage,
		chatSessionId,
		timestamp: Date.now()
	});

	try {
		// Format the message before sending
		const formattedMessage = formatText(cleanedMessage, {
			capitalizeFirst: false,
			fixCommonTypos: true,
			normalizeQuotes: true
		});

		const token = getAuthToken();
		if (!token) throw new Error('Not authenticated');

		const res = await fetch(`/api/chat?chat_session_id=${chatSessionId}`, {
			method: 'POST',
			headers: { 
				'Content-Type': 'application/json',
				'Authorization': `Bearer ${token}`
			},
			body: JSON.stringify({ message: formattedMessage })
		});

		if (!res.ok) {
			const data = await res.json().catch(() => ({}));
			const error = new Error(data.detail || `Request failed: ${res.status}`);
			logError(error, 'high', { status: res.status, queueId });
			throw error;
		}

		const data = await res.json();
		
		// Remove processed message from queue
		globalMessageQueue.removeById(queueId);
		
		// Format the response
		const formattedReply = formatText(data.reply, {
			capitalizeFirst: true,
			fixCommonTypos: true,
			normalizeQuotes: true,
			formatCodeBlocks: true
		});

		return { reply: formattedReply };
	} catch (error) {
		// Log error with stack trace
		logError(error as Error, 'high', { queueId, originalMessage: message });
		throw error;
	}
} 