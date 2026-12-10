/**
 * @module pages/Dashboard
 * @description FindHub Member Dashboard in crisp Nike-inspired monochrome editorial layout.
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Layout from '../components/Layout';
import { ArrowRight, Cpu, Plus, Search } from 'lucide-react';

const Dashboard = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalReported: 0,
        totalClaims: 0,
        pendingClaims: 0,
        resolvedItems: 0,
    });
    const [recentItems, setRecentItems] = useState([]);
    const [recentClaims, setRecentClaims] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [statsRes, itemsRes, claimsRes] = await Promise.all([
                    api.get('/v1/dashboard/stats').catch(() => ({ data: {} })),
                    api.get('/v1/items?limit=6').catch(() => ({ data: { items: [] } })),
                    api.get('/v1/claims/user/my-claims?limit=4').catch(() => ({ data: [] })),
                ]);

                setStats(statsRes.data || {});
                const itemsArr = itemsRes.data?.items || itemsRes.data || [];
                setRecentItems(Array.isArray(itemsArr) ? itemsArr.slice(0, 6) : []);
                setRecentClaims(Array.isArray(claimsRes.data) ? claimsRes.data.slice(0, 4) : []);
            } catch (err) {
                console.error('Dashboard fetch error:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    return (
        <Layout>
            <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-10 space-y-12">
                {/* Editorial Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#e5e5e5]">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#707072] mb-2">
                            Member Overview • {user?.role || 'Student'}
                        </p>
                        <h1 className="text-3xl md:text-4xl font-medium tracking-tight text-[#111111]">
                            Welcome back, {user?.fullName || 'FindHub Member'}
                        </h1>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <Link to="/report" className="fh-btn-primary">
                            <Plus size={18} />
                            Report Item
                        </Link>
                        <Link to="/inventory" className="fh-btn-secondary">
                            <Search size={18} />
                            Browse Catalog
                        </Link>
                        <Link to="/agent-hub" className="fh-btn-secondary">
                            <Cpu size={18} />
                            Agent Mesh
                        </Link>
                    </div>
                </div>

                {/* 4 KPI Blocks on #f5f5f5 */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                        { label: 'Active Reports', value: stats.totalReported ?? recentItems.length, tone: 'text-[#111111]' },
                        { label: 'My Claims', value: stats.totalClaims ?? recentClaims.length, tone: 'text-[#111111]' },
                        { label: 'Pending Review', value: stats.pendingClaims ?? 0, tone: 'text-[#d30005]' },
                        { label: 'Recovered Items', value: stats.resolvedItems ?? 0, tone: 'text-[#007d48]' },
                    ].map((kpi) => (
                        <div key={kpi.label} className="bg-[#f5f5f5] p-6">
                            <p className="text-xs font-medium uppercase tracking-wider text-[#707072]">
                                {kpi.label}
                            </p>
                            <p className={`text-4xl font-medium mt-2 ${kpi.tone}`}>
                                {loading ? '—' : kpi.value}
                            </p>
                        </div>
                    ))}
                </div>

                {/* Recent Campus Feed (3-up Flat Cards) */}
                <section>
                    <div className="flex items-end justify-between mb-6">
                        <div>
                            <h2 className="text-2xl font-medium text-[#111111]">Campus Feed</h2>
                            <p className="text-sm text-[#707072] mt-1">
                                Latest lost & found submissions indexed by VisionAgent
                            </p>
                        </div>
                        <Link to="/inventory" className="text-sm font-medium underline text-[#111111]">
                            View All
                        </Link>
                    </div>

                    {loading ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="bg-[#f5f5f5] aspect-[4/3] animate-pulse" />
                            ))}
                        </div>
                    ) : recentItems.length === 0 ? (
                        <div className="bg-[#f5f5f5] p-12 text-center">
                            <p className="text-[#707072] mb-4">No campus items reported yet.</p>
                            <Link to="/report" className="fh-btn-primary">
                                Report First Item
                            </Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-8">
                            {recentItems.map((item) => (
                                <Link key={item._id} to={`/item/${item._id}`} className="group block">
                                    <div className="bg-[#f5f5f5] aspect-[4/3] w-full overflow-hidden relative">
                                        {item.images?.[0] ? (
                                            <img
                                                src={item.images[0]}
                                                alt={item.itemAttributes?.category}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-[#9e9ea0] text-sm">
                                                NO IMAGE
                                            </div>
                                        )}
                                        <span className="absolute top-3 left-3 bg-white text-[#111111] border border-[#e5e5e5] text-xs font-medium px-3 py-1 rounded-full">
                                            {item.submissionType === 'lost' ? 'Lost' : 'Found'}
                                        </span>
                                    </div>
                                    <div className="pt-3 space-y-1">
                                        <h3 className="text-base font-medium text-[#111111]">
                                            {item.itemAttributes?.category} — {item.trackingId}
                                        </h3>
                                        <p className="text-sm text-[#707072] line-clamp-1">
                                            {item.location?.zoneId?.zoneName || 'Campus Zone'} • {item.itemAttributes?.description}
                                        </p>
                                        <p
                                            className={`text-sm font-medium ${
                                                item.submissionType === 'lost' ? 'text-[#d30005]' : 'text-[#007d48]'
                                            }`}
                                        >
                                            {item.submissionType === 'lost' ? 'Looking for Owner' : 'Available to Claim'}
                                        </p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>

                {/* Recent Claims */}
                <section className="pt-4 border-t border-[#e5e5e5]">
                    <div className="flex items-end justify-between mb-6">
                        <h2 className="text-2xl font-medium text-[#111111]">My Verification Claims</h2>
                        <Link to="/my-claims" className="text-sm font-medium underline text-[#111111]">
                            Manage Claims
                        </Link>
                    </div>

                    {recentClaims.length === 0 ? (
                        <div className="bg-[#f5f5f5] p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                            <p className="text-sm text-[#4b4b4d]">
                                You haven&apos;t submitted any ownership claims yet.
                            </p>
                            <Link to="/inventory" className="inline-flex items-center gap-1 text-sm font-medium underline text-[#111111]">
                                Browse Found Items <ArrowRight size={14} />
                            </Link>
                        </div>
                    ) : (
                        <div className="divide-y divide-[#e5e5e5] border-y border-[#e5e5e5]">
                            {recentClaims.map((claim) => (
                                <div key={claim._id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                                    <div>
                                        <p className="text-base font-medium text-[#111111]">
                                            {claim.itemId?.trackingId || 'Item Claim'} — {claim.itemId?.itemAttributes?.category || 'Item'}
                                        </p>
                                        <p className="text-sm text-[#707072]">
                                            AI Verification Score: {claim.proofScore || 0}% • Tier: {claim.confidenceTier}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span
                                            className={`text-sm font-medium capitalize ${
                                                claim.status === 'approved'
                                                    ? 'text-[#007d48]'
                                                    : claim.status === 'rejected'
                                                      ? 'text-[#d30005]'
                                                      : 'text-[#111111]'
                                            }`}
                                        >
                                            {claim.status}
                                        </span>
                                        <Link to="/my-claims" className="text-sm font-medium underline text-[#111111]">
                                            Details
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </Layout>
    );
};

export default Dashboard;
