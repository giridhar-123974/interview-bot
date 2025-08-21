import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Bot, User, Copy, ThumbsUp, ThumbsDown } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: string;
}

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
  isLoading?: boolean;
}

export function ChatInterface({ messages, onSendMessage, isLoading = false }: ChatInterfaceProps) {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [expandedMessageIds, setExpandedMessageIds] = useState<Set<string>>(new Set());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const toggleExpand = (id: string) => {
    setExpandedMessageIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col h-screen bg-app-surface">
      {/* Header */}
      <div className="border-b border-border p-4">
        <h1 className="text-xl font-semibold text-foreground">
          AI Interview Preparation
        </h1>
        <p className="text-sm text-muted-foreground">
          Get personalized guidance for your technical interviews
        </p>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-6 max-w-4xl mx-auto">
          {messages.length === 0 ? (
            <div className="text-center py-8">
              <Bot className="h-12 w-12 text-tech-primary mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-foreground mb-2">
                Welcome to AI Interview Prep Assistant
              </h2>
              <p className="text-muted-foreground max-w-md mx-auto">
                Start a conversation to get personalized interview preparation help. 
                Ask about technical concepts, practice problems, or interview strategies.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-6 max-w-2xl mx-auto">
                {[
                  "Explain time complexity with examples",
                  "Help me practice system design questions",
                  "Review my JavaScript knowledge",
                  "Prepare for behavioral questions"
                ].map((suggestion, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    className="text-left h-auto p-3 border-border bg-app-surface-elevated hover:bg-muted"
                    onClick={() => setInput(suggestion)}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`flex items-start space-x-3 ${
                  message.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                }`}
              >
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  message.role === 'user' 
                    ? 'bg-tech-primary text-tech-primary-foreground' 
                    : 'bg-app-surface-elevated border border-border'
                }`}>
                  {message.role === 'user' ? (
                    <User className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4 text-tech-primary" />
                  )}
                </div>
                <div className={`flex-1 max-w-3xl ${
                  message.role === 'user' ? 'text-right' : ''
                }`}>
                  <div className={`inline-block p-4 rounded-lg leading-relaxed ${
                    message.role === 'user'
                      ? 'bg-tech-primary text-tech-primary-foreground'
                      : 'bg-app-surface-elevated border border-border'
                  }`}>
                    <div className="prose prose-sm max-w-none dark:prose-invert [&>p]:mb-2 [&>ul]:my-2 [&>ol]:my-2 [&>h3]:mt-3 [&>pre]:my-3">
                      {message.role === 'assistant' ? (
                        (() => {
                          const isExpanded = expandedMessageIds.has(message.id);
                          const isLong = message.content.length > 600 || message.content.split('\n').length > 10;
                          const preview = isLong && !isExpanded
                            ? message.content.slice(0, 600) + '…'
                            : message.content;
                          return (
                            <>
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {preview}
                              </ReactMarkdown>
                              {isLong && (
                                <div className="mt-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 px-2 text-xs"
                                    onClick={() => toggleExpand(message.id)}
                                  >
                                    {isExpanded ? 'Show less' : 'Show more'}
                                  </Button>
                                </div>
                              )}
                            </>
                          );
                        })()
                      ) : (
                        message.content.split('\n').map((line, index) => (
                          <p
                            key={index}
                            className={`mb-2 last:mb-0 ${
                              message.role === 'user' ? 'text-tech-primary-foreground' : 'text-foreground'
                            }`}
                          >
                            {line}
                          </p>
                        ))
                      )}
                    </div>
                  </div>
                  <div className={`flex items-center space-x-2 mt-2 text-xs text-muted-foreground ${
                    message.role === 'user' ? 'justify-end' : ''
                  }`}>
                    <span className="opacity-70">{message.timestamp}</span>
                    {message.role === 'assistant' && (
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => copyToClipboard(message.content)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          {isLoading && (
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-app-surface-elevated border border-border flex items-center justify-center">
                <Bot className="h-4 w-4 text-tech-primary" />
              </div>
              <div className="flex-1">
                <div className="inline-block p-4 rounded-lg bg-app-surface-elevated border border-border">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-tech-primary rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-tech-primary rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                    <div className="w-2 h-2 bg-tech-primary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="border-t border-border p-4">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
          <div className="relative">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything about technical interviews..."
              className="min-h-[60px] max-h-32 pr-12 bg-chat-input border-border resize-none focus:ring-tech-primary focus:border-tech-primary"
              disabled={isLoading}
            />
            <Button
              type="submit"
              size="sm"
              className="absolute bottom-2 right-2 h-8 w-8 p-0 bg-tech-primary hover:bg-tech-primary-hover text-tech-primary-foreground"
              disabled={!input.trim() || isLoading}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Press Enter to send, Shift+Enter for new line
          </p>
        </form>
      </div>
    </div>
  );
}