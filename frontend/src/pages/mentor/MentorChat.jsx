import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare, Send, ArrowLeft, Users } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import toast from 'react-hot-toast';

const MentorChat = () => {
  const { user, token } = useAuth();
  const [searchParams] = useSearchParams();
  const requestId = searchParams.get('requestId');
  const teamId = searchParams.get('teamId');

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mentorships, setMentorships] = useState([]);
  const [requestDetails, setRequestDetails] = useState(null);
  const messagesEndRef = useRef(null);

  // If no requestId, show list of active mentorships with chat links
  useEffect(() => {
    if (!requestId) {
      const fetchMentorships = async () => {
        setLoading(true);
        try {
          const res = await api.get('/api/matching/mentor-requests?status=ACCEPTED');
          setMentorships(res.data?.requests || []);
        } catch (err) {
          console.error('Error:', err);
        } finally {
          setLoading(false);
        }
      };
      fetchMentorships();
    } else {
      // Fetch request details for header
      api.get(`/api/matching/mentor-requests/${requestId}`)
        .then((res) => {
          if (res.data?.request) setRequestDetails(res.data.request);
        })
        .catch(() => {});
    }
  }, [user, requestId]);

  // Fetch messages for a specific mentorship
  const fetchMessages = useCallback(async () => {
    if (!requestId) return;
    setLoading(true);
    try {
      const roomId = `mentor_${requestId}`;
      const res = await api.get(`/api/chat/messages/${roomId}`).catch(() => ({ data: { messages: [] } }));
      const list = res.data?.messages || [];
      setMessages(Array.isArray(list) ? list.reverse() : []);
    } catch (err) {
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !requestId) return;

    setSending(true);
    try {
      const roomId = `mentor_${requestId}`;
      // Use REST endpoint to persist message
      await api.post(`/api/chat/messages/${roomId}`, {
        content: newMessage.trim(),
        type: 'TEXT',
      });

      // Optimistic UI update
      setMessages((prev) => [
        ...prev,
        {
          _id: Date.now().toString(),
          teamId: roomId,
          senderId: user?.id || user?._id,
          senderName: user?.name || 'You',
          content: newMessage.trim(),
          type: 'TEXT',
          createdAt: new Date().toISOString(),
        },
      ]);
      setNewMessage('');

      // Refresh messages from server
      setTimeout(() => fetchMessages(), 500);
    } catch (err) {
      toast.error('Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  if (!requestId) {
    // Show mentorship selector
    if (loading) return <LoadingSpinner text="Loading conversations..." size="lg" />;

    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Mentorship Chat</h1>
          <p className="text-sm text-slate-400 mt-1">Select a mentorship to start or continue a conversation.</p>
        </div>

        {mentorships.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No Active Mentorships"
            description="Accept mentorship requests first to start conversations with teams."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mentorships.map((m) => {
              const isMentorUser = user?.role === 'MENTOR';
              const cardTitle = isMentorUser
                ? (m.teamName || 'Team')
                : (m.mentorName ? `${m.mentorName}` : (m.teamName || 'Mentorship'));
              const cardSubtitle = isMentorUser
                ? `Squad: ${m.teamName || 'Team'}`
                : `Team: ${m.teamName || 'Squad'}`;

              return (
                <Card key={m._id} hover className="p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-100">{cardTitle}</h3>
                    <Badge color="green" size="sm">ACTIVE</Badge>
                  </div>
                  <p className="text-xs text-slate-400">{cardSubtitle} {m.domain ? `· ${m.domain}` : ''}</p>
                  <a href={`/dashboard/mentor/chat?requestId=${m._id}&teamId=${m.teamId}`}>
                    <Button variant="primary" size="sm" className="w-full" icon={MessageSquare}>
                      Open Chat
                    </Button>
                  </a>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Chat view
  const userId = user?.id || user?._id;

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <a href="/dashboard/mentor/chat" className="text-slate-400 hover:text-slate-200">
            <ArrowLeft className="w-4 h-4" />
          </a>
          <div>
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              {requestDetails?.mentorName && user?.role !== 'MENTOR'
                ? `Chat with ${requestDetails.mentorName}`
                : requestDetails?.teamName
                ? `Mentorship Chat — ${requestDetails.teamName}`
                : 'Mentorship Chat'}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {requestDetails?.teamName ? `Team: ${requestDetails.teamName}` : `Team: ${teamId?.slice(-8) || 'Squad'}`}
              {requestDetails?.mentorName ? ` · Mentor: ${requestDetails.mentorName}` : ''}
            </p>
          </div>
        </div>
        <Badge color="green" size="sm">Active Session</Badge>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <LoadingSpinner text="Loading messages..." size="md" />
        ) : messages.length === 0 ? (
          <div className="text-center py-16 text-slate-500 text-sm">
            <MessageSquare className="w-10 h-10 mx-auto mb-3 text-slate-700" />
            No messages yet. Start the conversation!
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === userId;
            return (
              <div key={msg._id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-xs sm:max-w-md px-4 py-2.5 rounded-2xl text-sm ${
                  msg.type === 'SYSTEM'
                    ? 'bg-slate-800/50 text-slate-500 italic text-center mx-auto text-xs'
                    : isMe
                      ? 'bg-violet-600/90 text-white rounded-br-sm'
                      : 'bg-slate-800/90 text-slate-200 rounded-bl-sm border border-slate-700/50'
                }`}>
                  {!isMe && msg.type !== 'SYSTEM' && (
                    <div className="text-[10px] font-semibold text-emerald-400 mb-0.5">{msg.senderName || 'User'}</div>
                  )}
                  <p>{msg.content}</p>
                  <div className={`text-[9px] mt-1 ${isMe ? 'text-violet-200/60' : 'text-slate-500'}`}>
                    {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString() : ''}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <form onSubmit={handleSend} className="p-4 border-t border-slate-800/80">
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 rounded-xl bg-slate-900 border border-slate-800 px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-violet-500 placeholder:text-slate-600"
            disabled={sending}
          />
          <Button type="submit" variant="primary" size="sm" icon={Send} loading={sending} disabled={!newMessage.trim()}>
            Send
          </Button>
        </div>
      </form>
    </div>
  );
};

export default MentorChat;
