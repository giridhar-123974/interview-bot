import { useState, useEffect } from "react";
import { ChatSidebar } from "@/components/chat/ChatSidebar";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { useNavigate } from "react-router-dom";
import { 
  sendInterviewMessage, 
  getCurrentUser, 
  createChatSession, 
  getChatSessions, 
  deleteChatSession, 
  getChatMessages,
  clearAuth,
  ChatSession as DBChatSession
} from "@/lib/api";
import { globalDialogueGraph, createDialogueNode, simulateDialoguePath } from "@/lib/graph";
import { globalDebugStack, logError, captureStackTrace } from "@/lib/stack";
import { getTextStats, extractKeywords } from "@/lib/string-utils";

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: string;
}

interface Chat {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: string;
  messages: Message[];
}

const Chat = () => {
  const navigate = useNavigate();
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const checkAuthAndLoadChats = async () => {
      try {
        const user = await getCurrentUser();
        if (!user) {
          navigate("/login");
          return;
        }
        
        setUserName(user.name);
        
        // Load chat sessions from database
        const dbChatSessions = await getChatSessions();
        const chatSessions: Chat[] = dbChatSessions.map(session => ({
          id: session.id.toString(),
          title: session.title,
          lastMessage: "Start your interview preparation journey",
          timestamp: "Just now",
          messages: []
        }));
        
        setChats(chatSessions);
        
        // Set active chat to first session or create new one
        if (chatSessions.length > 0) {
          setActiveChat(chatSessions[0].id);
        } else {
          // Create initial chat session
          const newSession = await createChatSession("New Interview Prep Session");
          const initialChat: Chat = {
            id: newSession.id.toString(),
            title: newSession.title,
            lastMessage: "Start your interview preparation journey",
            timestamp: "Just now",
            messages: []
          };
          setChats([initialChat]);
          setActiveChat(initialChat.id);
        }
      } catch (error) {
        console.error("Auth check failed:", error);
        clearAuth();
        navigate("/login");
      }
    };

    checkAuthAndLoadChats();
  }, [navigate]);

  // Load messages when the active chat changes
  useEffect(() => {
    const loadMessagesForActiveChat = async () => {
      if (!activeChat) return;
      try {
        const msgs = await getChatMessages(parseInt(activeChat));
        setChats(prev => prev.map(chat => {
          if (chat.id !== activeChat) return chat;
          const last = msgs[msgs.length - 1];
          return {
            ...chat,
            messages: msgs,
            lastMessage: last ? (last.content.length > 50 ? `${last.content.slice(0, 50)}...` : last.content) : chat.lastMessage,
            timestamp: last ? last.timestamp : chat.timestamp,
          };
        }));
      } catch (error) {
        console.error("Failed to load chat messages:", error);
      }
    };

    loadMessagesForActiveChat();
  }, [activeChat]);

  const handleSendMessage = async (content: string) => {
    if (!activeChat) return;

    // Capture stack trace for debugging
    captureStackTrace('handleSendMessage', 'Chat.tsx', 1, 1, { content, activeChat });

    const userMessage: Message = {
      id: Date.now().toString(),
      content,
      role: 'user',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    // Add user message to dialogue graph for path modeling
    const userNode = createDialogueNode(content, 'user_input', {
      context: { chatId: activeChat, timestamp: Date.now() }
    });
    globalDialogueGraph.addNode(userNode);

    // Add user message to UI immediately
    setChats(prev => prev.map(chat => 
      chat.id === activeChat 
        ? { 
            ...chat, 
            messages: [...chat.messages, userMessage],
            lastMessage: content,
            timestamp: "Just now"
          }
        : chat
    ));

    // Call backend
    setIsLoading(true);
    try {
      // Analyze user input for better response modeling
      const textStats = getTextStats(content);
      const keywords = extractKeywords(content, 5);
      
      const { reply } = await sendInterviewMessage(content, parseInt(activeChat));
      
      // Create AI response node and connect to user node
      const aiNode = createDialogueNode(reply, 'ai_response', {
        confidence: 0.85,
        responseTime: Date.now() - Date.parse(userMessage.timestamp),
        tokens: textStats.wordCount * 1.5, // Rough estimate
        context: { keywords, textStats }
      });
      globalDialogueGraph.addNode(aiNode);
      globalDialogueGraph.addEdge(userNode.id, aiNode.id);

      // Simulate dialogue path for analysis
      const dialoguePath = simulateDialoguePath(content, reply, 0.85, 1000, textStats.wordCount * 1.5);

      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        content: reply,
        role: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setChats(prev => prev.map(chat => 
        chat.id === activeChat 
          ? { 
              ...chat, 
              messages: [...chat.messages, aiResponse],
              lastMessage: aiResponse.content.substring(0, 50) + "...",
              timestamp: "Just now"
            }
          : chat
      ));

      // Log successful dialogue path for analysis
      console.log('Dialogue path created:', {
        pathId: dialoguePath.pathId,
        confidence: dialoguePath.confidence,
        totalTokens: dialoguePath.totalTokens,
        keywords
      });

    } catch (err: any) {
      // Log error with stack trace
      logError(err, 'high', { content, activeChat });

      // Create error node in dialogue graph
      const errorNode = createDialogueNode(`Error: ${err?.message || 'Unknown error'}`, 'error', {
        context: { originalContent: content, chatId: activeChat }
      });
      globalDialogueGraph.addNode(errorNode);
      globalDialogueGraph.addEdge(userNode.id, errorNode.id);

      const errorMessage: Message = {
        id: (Date.now() + 2).toString(),
        content: `Error: ${err?.message || 'Failed to contact interview coach API.'}`,
        role: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChats(prev => prev.map(chat => 
        chat.id === activeChat 
          ? { ...chat, messages: [...chat.messages, errorMessage] }
          : chat
      ));
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = async () => {
    try {
      const newSession = await createChatSession(`${userName}'s Interview Prep Session`);
      const newChat: Chat = {
        id: newSession.id.toString(),
        title: newSession.title,
        lastMessage: "New conversation started",
        timestamp: "Just now",
        messages: []
      };
      
      setChats(prev => [newChat, ...prev]);
      setActiveChat(newChat.id);
    } catch (error) {
      console.error("Failed to create new chat:", error);
    }
  };

  const handleDeleteChat = async (chatId: string) => {
    try {
      await deleteChatSession(parseInt(chatId));
      setChats(prev => prev.filter(chat => chat.id !== chatId));
      if (activeChat === chatId) {
        setActiveChat(chats.length > 1 ? chats[0].id : null);
      }
    } catch (error) {
      console.error("Failed to delete chat:", error);
    }
  };

  const handleLogout = () => {
    clearAuth();
    setChats([]);
    setActiveChat(null);
    setUserName("");
    navigate("/login");
  };

  const currentChat = chats.find(chat => chat.id === activeChat);

  return (
    <div className="flex h-screen bg-app-background">
      <ChatSidebar
        chats={chats}
        activeChat={activeChat}
        onSelectChat={setActiveChat}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onLogout={handleLogout}
        userName={userName}
      />
      <div className="flex-1">
        <ChatInterface
          messages={currentChat?.messages || []}
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
};

export default Chat;