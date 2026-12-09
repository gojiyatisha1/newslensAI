import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Trash2,
  ExternalLink,
  User,
  Plus,
  RefreshCw,
  CornerDownLeft,
  ShieldCheck,
  Split,
  MessageSquare,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const SUGGESTED_QUERIES = [
  'What is happening in India today?',
  'Summarize the latest technology news in India',
  'Explain the latest economic policy in simple English',
  'How are different publishers covering the current political debate?',
  'What are the key points in today’s business headlines?',
];

export const AIAssistantPage = () => {
  const { user, isAuthenticated } = useAuth();
  const [messages, setMessages] = useState([
    {
      id: 'welcome-msg',
      sender: 'ai',
      text: "Hello! I am your **NewsLens AI Assistant**. I scan real-time coverage from India's top publishers (Times of India, The Hindu, NDTV, Indian Express, and business dailies) to give you balanced summaries, comparative viewpoints, and clear explanations with direct source links.\n\nHow can I help you understand today's news?",
      sources: [],
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Load chat history from backend if authenticated
  useEffect(() => {
    const loadChatHistory = async () => {
      if (!isAuthenticated) return;
      try {
        const res = await api.get('/ai/chat/history');
        if (res.data?.success && res.data.messages?.length > 0) {
          setMessages(res.data.messages);
        }
      } catch (err) {
        // Fallback to local welcome message
      }
    };

    loadChatHistory();
  }, [isAuthenticated]);

  const handleSend = async (queryText = null) => {
    const query = (queryText || inputQuery).trim();
    if (!query || loading) return;

    const userMsg = {
      id: Date.now().toString(),
      sender: 'user',
      text: query,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!queryText) setInputQuery('');
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', {
        message: query,
        history: messages.slice(-6), // Send last few messages for conversational context
      });

      if (res.data?.success) {
        const aiMsg = {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: res.data.reply,
          sources: res.data.sources || [],
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, aiMsg]);
      } else {
        throw new Error(res.data?.message || 'Failed to process AI response');
      }
    } catch (err) {
      console.error('Chat error:', err);
      const errorReply = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: "I am having difficulty retrieving real-time publisher feeds right now. However, I am ready to analyze any specific Indian news topic or article text you provide. Please try asking again in a moment.",
        sources: [],
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorReply]);
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = async () => {
    try {
      if (isAuthenticated) {
        await api.delete('/ai/chat/history');
      }
    } catch (e) {
      // Ignore
    }
    setMessages([
      {
        id: 'new-session',
        sender: 'ai',
        text: "New session started. Ask me to summarize recent Indian news, explain complex policies in simple English, or compare how different newsrooms are reporting a major event.",
        sources: [],
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  return (
    <div className="min-h-screen py-6 max-w-5xl mx-auto px-4 sm:px-6 flex flex-col h-[calc(100vh-5rem)]">
      
      {/* Top Assistant Header */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 shadow-sm flex items-center justify-between shrink-0 mb-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-purple-700 via-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-purple-600/30">
              <Bot className="w-6 h-6" />
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#13111c]" />
          </div>

          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <span>NewsLens AI Assistant</span>
              <span className="px-2 py-0.5 text-[10px] rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-bold uppercase">
                Active Intelligence
              </span>
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Grounded on authentic Indian news articles • Contextual Q&A • Direct citations
            </p>
          </div>
        </div>

        <button
          onClick={handleNewChat}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 border border-gray-200 dark:border-purple-900/30 flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">New Chat</span>
        </button>
      </div>

      {/* Chat Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 rounded-2xl bg-gray-50/50 dark:bg-[#0c0b12] border border-gray-200/70 dark:border-purple-900/20">
        
        {messages.map((msg) => {
          const isAi = msg.sender === 'ai';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-3xl ${isAi ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-white text-xs font-bold ${
                  isAi
                    ? 'bg-purple-600 shadow-sm shadow-purple-600/30'
                    : 'bg-indigo-600'
                }`}
              >
                {isAi ? <Bot className="w-4 h-4" /> : user?.fullName?.charAt(0) || <User className="w-4 h-4" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed space-y-3 ${
                  isAi
                    ? 'bg-white dark:bg-[#13111c] text-gray-800 dark:text-gray-200 border border-gray-200/80 dark:border-purple-900/30 shadow-sm'
                    : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/20'
                }`}
              >
                <div className="whitespace-pre-wrap">
                  {msg.text}
                </div>

                {/* Source Citations */}
                {isAi && msg.sources && msg.sources.length > 0 && (
                  <div className="pt-3 border-t border-gray-100 dark:border-purple-900/20 space-y-1.5">
                    <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                      Referenced Publishers:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.sources.map((src, i) => (
                        <a
                          key={i}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:underline flex items-center gap-1 border border-purple-200/50 dark:border-purple-800/30"
                        >
                          <span>{src.publisher || 'Indian News'}</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className={`text-[10px] ${isAi ? 'text-gray-400' : 'text-purple-200'} text-right`}>
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator when waiting */}
        {loading && (
          <div className="flex gap-3 mr-auto max-w-xl">
            <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/30 flex items-center gap-1.5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-purple-500 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-purple-500 animate-bounce [animation-delay:0.2s]" />
              <span className="w-2 h-2 rounded-full bg-purple-500 animate-bounce [animation-delay:0.4s]" />
              <span className="text-xs text-gray-400 ml-2">Consulting Indian news feeds...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions Pills */}
      <div className="py-2 overflow-x-auto flex items-center gap-2 scrollbar-none shrink-0">
        {SUGGESTED_QUERIES.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(q)}
            disabled={loading}
            className="px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap bg-white dark:bg-[#13111c] text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-purple-900/30 hover:border-purple-400 hover:text-purple-600 dark:hover:text-purple-400 transition-colors shrink-0 shadow-sm cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="mt-2 relative shrink-0 flex items-center gap-2"
      >
        <input
          type="text"
          placeholder="Ask about any Indian news topic, policy, or publisher coverage..."
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          disabled={loading}
          className="w-full pl-4 pr-12 py-3 text-xs sm:text-sm rounded-2xl bg-white dark:bg-[#13111c] border border-gray-200 dark:border-purple-900/40 text-gray-900 dark:text-white focus:outline-none focus:border-purple-500 shadow-md transition-all"
        />

        <button
          type="submit"
          disabled={!inputQuery.trim() || loading}
          className="absolute right-2 p-2 rounded-xl bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-40 disabled:hover:bg-purple-600 transition-colors shadow-md shadow-purple-600/30 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

    </div>
  );
};
