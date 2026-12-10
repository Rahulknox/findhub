/**
 * @module pages/Notifications
 * @description FindHub Notifications page in Nike-inspired monochrome layout.
 */

import React, { useEffect, useState } from 'react';
import api from '../services/api';
import Layout from '../components/Layout';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';

const Notifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    const fetchNotifications = async () => {
        try {
            const res = await api.get('/v1/notifications');
            const list = Array.isArray(res.data?.notifications)
                ? res.data.notifications
                : Array.isArray(res.data)
                  ? res.data
                  : [];
            setNotifications(list);
        } catch (err) {
            console.error('Failed to fetch notifications:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    const markAllRead = async () => {
        await api.put('/v1/notifications/mark-all-read').catch(() => {});
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    };

    const deleteNotif = async (id) => {
        await api.delete(`/v1/notifications/${id}`).catch(() => {});
        setNotifications((prev) => prev.filter((n) => n._id !== id));
    };

    const filtered =
        filter === 'unread'
            ? notifications.filter((n) => !n.isRead)
            : filter === 'read'
              ? notifications.filter((n) => n.isRead)
              : notifications;

    return (
        <Layout>
            <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-10 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#e5e5e5]">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#707072] mb-2">
                            Recovery Alerts
                        </p>
                        <h1 className="text-3xl font-medium text-[#111111]">
                            Notifications ({filtered.length})
                        </h1>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {['all', 'unread', 'read'].map((f) => (
                            <button
                                key={f}
                                type="button"
                                onClick={() => setFilter(f)}
                                className={filter === f ? 'fh-chip-active capitalize' : 'fh-chip capitalize'}
                            >
                                {f}
                            </button>
                        ))}
                        <button type="button" onClick={markAllRead} className="fh-btn-secondary h-10 px-4 text-sm">
                            <CheckCheck size={16} />
                            Mark All Read
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-20 bg-[#f5f5f5] animate-pulse" />
                        ))}
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="bg-[#f5f5f5] p-14 text-center">
                        <Bell size={28} className="mx-auto mb-3 text-[#707072]" />
                        <p className="text-base font-medium text-[#111111]">No notifications</p>
                        <p className="text-sm text-[#707072] mt-1">
                            Match alerts and verification updates from FindHub agents will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-[#e5e5e5] border-y border-[#e5e5e5]">
                        {filtered.map((n) => (
                            <div key={n._id} className="py-5 flex items-start justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-2">
                                        {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#007d48]" />}
                                        <h3 className="text-base font-medium text-[#111111]">{n.title || 'FindHub Alert'}</h3>
                                    </div>
                                    <p className="text-sm text-[#4b4b4d] mt-1">{n.message || n.content}</p>
                                    <p className="text-xs text-[#707072] mt-1">
                                        {new Date(n.sentAt || n.createdAt).toLocaleString()}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Delete notification"
                                    onClick={() => deleteNotif(n._id)}
                                    className="w-9 h-9 rounded-full bg-[#f5f5f5] hover:bg-[#e5e5e5] flex items-center justify-center text-[#707072] hover:text-[#d30005]"
                                >
                                    <Trash2 size={15} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default Notifications;
