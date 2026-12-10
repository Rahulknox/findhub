/**
 * @module pages/Profile
 * @description FindHub User Profile page in Nike-inspired monochrome layout.
 */

import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Layout from '../components/Layout';
import { Loader2, Save } from 'lucide-react';

const Profile = () => {
    const { user, updateProfile } = useAuth();
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [stats, setStats] = useState({ totalReported: 0, totalClaims: 0, resolvedItems: 0 });
    const [formData, setFormData] = useState({
        fullName: user?.fullName || '',
        phone: user?.phone || '',
    });

    useEffect(() => {
        api.get('/v1/dashboard/stats')
            .then((res) => setStats(res.data || {}))
            .catch(() => {});
    }, []);

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage('');
        try {
            await updateProfile(formData);
            setMessage('Profile updated.');
        } catch {
            setMessage('Could not update profile.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Layout>
            <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
                <div className="pb-6 border-b border-[#e5e5e5]">
                    <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#707072] mb-2">
                        Account • {user?.role || 'Member'}
                    </p>
                    <h1 className="text-3xl font-medium text-[#111111]">
                        {user?.fullName || 'FindHub Profile'}
                    </h1>
                    <p className="text-sm text-[#707072] mt-1">{user?.email}</p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                    {[
                        { label: 'Items Reported', value: stats.totalReported ?? 0 },
                        { label: 'Claims Submitted', value: stats.totalClaims ?? 0 },
                        { label: 'Recovered', value: stats.resolvedItems ?? 0 },
                    ].map((s) => (
                        <div key={s.label} className="bg-[#f5f5f5] p-5">
                            <p className="text-xs text-[#707072]">{s.label}</p>
                            <p className="text-2xl font-medium text-[#111111] mt-1">{s.value}</p>
                        </div>
                    ))}
                </div>

                {message && (
                    <div className="p-4 bg-[#f5f5f5] text-sm font-medium text-[#007d48]">{message}</div>
                )}

                <form onSubmit={handleSave} className="space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-[#111111] mb-2">Full Name</label>
                        <input
                            type="text"
                            value={formData.fullName}
                            onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
                            className="w-full h-12 px-4 bg-[#f5f5f5] text-[#111111] rounded-[24px] outline-none focus:bg-white focus:ring-2 focus:ring-[#111111]"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-[#111111] mb-2">Phone</label>
                        <input
                            type="text"
                            value={formData.phone}
                            onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                            className="w-full h-12 px-4 bg-[#f5f5f5] text-[#111111] rounded-[24px] outline-none focus:bg-white focus:ring-2 focus:ring-[#111111]"
                        />
                    </div>
                    <button type="submit" disabled={saving} className="fh-btn-primary">
                        {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                        Save Changes
                    </button>
                </form>
            </div>
        </Layout>
    );
};

export default Profile;
