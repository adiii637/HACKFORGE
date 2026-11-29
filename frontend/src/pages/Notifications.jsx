import React, { useState, useEffect } from 'react';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import api from '../api/client';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import toast from 'react-hot-toast';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/notifications');
      const list = res.data?.notifications || res.data?.data || [];
      setNotifications(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load notifications:', err);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAsRead = async (id) => {
    try {
      await api.patch(`/api/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id || n.id === id ? { ...n, isRead: true } : n))
      );
      toast.success('Marked as read');
    } catch (err) {
      toast.error('Failed to update notification');
    }
  };

  const markAllRead = async () => {
    try {
      await api.post('/api/notifications/mark-all-read');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error('Failed to mark all as read');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">Notifications</h1>
          <p className="text-sm text-slate-400 mt-1">
            Stay alerted on join requests, team events, and Kafka-dispatched messages.
          </p>
        </div>

        {notifications.some((n) => !n.isRead) && (
          <Button
            onClick={markAllRead}
            variant="secondary"
            size="sm"
            icon={CheckCheck}
          >
            Mark All Read
          </Button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner text="Retrieving notification stream..." size="lg" />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="All Caught Up!"
          description="You do not have any notifications at the moment."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const notifId = n._id || n.id;
            return (
              <div
                key={notifId}
                className={`p-4 rounded-2xl glass-card flex items-start justify-between gap-4 transition-all ${
                  !n.isRead ? 'border-violet-500/40 bg-violet-950/10' : 'border-slate-800'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                      !n.isRead ? 'bg-violet-400' : 'bg-slate-700'
                    }`}
                  />
                  <div>
                    <h4 className="text-sm font-semibold text-slate-200">
                      {n.title || n.eventType || 'System Notification'}
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                      {n.message}
                    </p>
                    <span className="text-[10px] text-slate-500 block mt-2">
                      {n.createdAt ? new Date(n.createdAt).toLocaleString() : 'Recent'}
                    </span>
                  </div>
                </div>

                {!n.isRead && (
                  <Button
                    onClick={() => markAsRead(notifId)}
                    variant="ghost"
                    size="sm"
                    icon={Check}
                  >
                    Done
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notifications;
