import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Send, MessageSquare, AlertCircle, CheckCircle2 } from 'lucide-react';
import api, { getStoredToken } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const Chat = () => {
  const { teamId } = useParams();
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    // 1. Load historic messages from REST API
    const loadHistory = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/api/chat/messages/${teamId}`);
        const list = res.data?.messages || res.data || [];
        setMessages(Array.isArray(list) ? list : []);
      } catch (err) {
        console.warn('Could not load chat history:', err);
      } finally {
        setLoading(false);
        scrollToBottom();
      }
    };

    loadHistory();

    // 2. Establish Socket.IO real-time connection
    const token = getStoredToken();
    const socket = io('http://localhost:5006', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join_room', { teamId });
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('receive_message', (msg) => {
      setMessages((prev) => [...prev, msg]);
      scrollToBottom();
    });

    socket.on('error_msg', (err) => {
      console.error('Socket error received:', err);
    });

    return () => {
      if (socket) {
        socket.emit('leave_room', { teamId });
        socket.disconnect();
      }
    };
  }, [teamId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const payload = {
      teamId,
      content: inputText.trim(),
    };

    if (socketRef.current && connected) {
      socketRef.current.emit('send_message', payload);
    } else {
      // Fallback optimistic UI
      const optimisticMsg = {
        _id: Math.random().toString(36),
        senderId: user?._id || user?.id,
        senderName: user?.name || 'Me',
        content: inputText.trim(),
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticMsg]);
    }

    setInputText('');
  };

  return (
    <div className="glass-card rounded-2xl border border-slate-800 flex flex-col h-[650px] overflow-hidden">
      {/* Chat Header */}
      <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100">Live Team Frequency</h3>
            <p className="text-[11px] text-slate-400">Real-time WebSocket synchronization</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${
              connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
            }`}
          />
          <span className="text-[11px] font-mono text-slate-400">
            {connected ? 'Socket 5006: Connected' : 'Connecting Socket...'}
          </span>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 p-6 overflow-y-auto space-y-4">
        {loading ? (
          <LoadingSpinner text="Retrieving team chat ledger..." size="md" />
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8">
            <MessageSquare className="w-10 h-10 text-slate-600 mb-2" />
            <p className="text-sm text-slate-400 font-medium">No messages yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Start the discussion! Brainstorm, coordinate tasks, or share links.
            </p>
          </div>
        ) : (
          messages.map((msg, i) => {
            const isMe =
              msg.senderId === user?._id ||
              msg.senderId === user?.id ||
              msg.sender === user?._id ||
              msg.sender === user?.id;

            return (
              <div
                key={msg._id || i}
                className={`flex items-start gap-3 ${isMe ? 'flex-row-reverse' : ''}`}
              >
                <Avatar
                  name={msg.senderName || (isMe ? user?.name : 'Member')}
                  size="sm"
                  className="mt-0.5"
                />
                <div
                  className={`max-w-md rounded-2xl p-3.5 text-xs ${
                    isMe
                      ? 'bg-violet-600 text-white rounded-tr-none'
                      : 'bg-slate-800 text-slate-200 border border-slate-700/80 rounded-tl-none'
                  }`}
                >
                  <div
                    className={`font-semibold mb-1 text-[11px] ${
                      isMe ? 'text-violet-200' : 'text-slate-400'
                    }`}
                  >
                    {isMe ? 'You' : msg.senderName || 'Teammate'}
                  </div>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.content || msg.message}</p>
                  <span
                    className={`block mt-1 text-[10px] ${
                      isMe ? 'text-violet-300' : 'text-slate-500'
                    }`}
                  >
                    {msg.createdAt
                      ? new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Now'}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSendMessage}
        className="p-4 border-t border-slate-800 bg-slate-900/60 flex items-center gap-3"
      >
        <input
          type="text"
          placeholder="Type a message to your team..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-violet-500"
        />
        <Button type="submit" variant="primary" size="md" icon={Send}>
          Send
        </Button>
      </form>
    </div>
  );
};

export default Chat;
