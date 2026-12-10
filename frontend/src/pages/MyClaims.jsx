/**
 * @module pages/MyClaims
 * @description FindHub My Claims page in crisp Nike-inspired monochrome layout.
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import Layout from '../components/Layout';

const MyClaims = () => {
    const [claims, setClaims] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        api.get('/v1/claims/user/my-claims')
            .then((res) => {
                const list = Array.isArray(res.data?.claims)
                    ? res.data.claims
                    : Array.isArray(res.data)
                      ? res.data
                      : [];
                setClaims(list);
            })
            .catch((err) => console.error('Failed to fetch claims:', err))
            .finally(() => setLoading(false));
    }, []);

    const filtered = filter === 'all' ? claims : claims.filter((c) => c.status === filter);
    const apiBase = import.meta.env.VITE_API_URL
        ? import.meta.env.VITE_API_URL.replace(/\/$/, '')
        : import.meta.env.PROD
          ? ''
          : 'http://localhost:3000';

    return (
        <Layout>
            <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-10 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#e5e5e5]">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#707072] mb-2">
                            Ownership Verification
                        </p>
                        <h1 className="text-3xl font-medium text-[#111111]">
                            My Claims ({filtered.length})
                        </h1>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {['all', 'approved', 'pending', 'rejected'].map((f) => (
                            <button
                                key={f}
                                type="button"
                                onClick={() => setFilter(f)}
                                className={filter === f ? 'fh-chip-active capitalize' : 'fh-chip capitalize'}
                            >
                                {f}
                            </button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-24 bg-[#f5f5f5] animate-pulse" />
                        ))}
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="bg-[#f5f5f5] p-14 text-center space-y-4">
                        <p className="text-base font-medium text-[#111111]">No claims in this view</p>
                        <Link to="/inventory" className="fh-btn-primary">
                            Browse Campus Items
                        </Link>
                    </div>
                ) : (
                    <div className="divide-y divide-[#e5e5e5] border-y border-[#e5e5e5]">
                        {filtered.map((claim) => {
                            const item = claim.itemId || {};
                            return (
                                <div key={claim._id} className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="flex items-center gap-4">
                                        <div className="w-20 h-20 bg-[#f5f5f5] flex-shrink-0 overflow-hidden">
                                            {item.images?.[0] && (
                                                <img src={item.images[0]} alt="" className="w-full h-full object-cover" />
                                            )}
                                        </div>
                                        <div>
                                            <p className="text-xs font-mono text-[#707072]">{item.trackingId || 'ITEM'}</p>
                                            <h3 className="text-base font-medium text-[#111111]">
                                                {item.itemAttributes?.category || 'Campus Item'}
                                            </h3>
                                            <p className="text-sm text-[#707072]">
                                                VerifierAgent Score: <span className="text-[#111111] font-medium">{claim.proofScore || 0}%</span> • Tier: {claim.confidenceTier}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3">
                                        <span
                                            className={`text-sm font-medium capitalize px-3 py-1 rounded-full bg-[#f5f5f5] ${
                                                claim.status === 'approved'
                                                    ? 'text-[#007d48]'
                                                    : claim.status === 'rejected'
                                                      ? 'text-[#d30005]'
                                                      : 'text-[#111111]'
                                            }`}
                                        >
                                            {claim.status}
                                        </span>
                                        {item._id && (
                                            <Link to={`/item/${item._id}`} className="fh-btn-secondary h-10 px-5 text-sm">
                                                View Item
                                            </Link>
                                        )}
                                        {claim.status === 'approved' && (
                                            <button
                                                type="button"
                                                onClick={async () => {
                                                    const pdfRes = await api.get(`/v1/claims/${claim._id}/handover-pdf`, { responseType: 'blob' });
                                                    const url = URL.createObjectURL(new Blob([pdfRes.data], { type: 'application/pdf' }));
                                                    const a = document.createElement('a');
                                                    a.href = url;
                                                    a.download = `findhub-handover-${item.trackingId || claim._id}.pdf`;
                                                    a.click();
                                                    URL.revokeObjectURL(url);
                                                }}
                                                className="fh-btn-primary h-10 px-5 text-sm"
                                            >
                                                Download Handover PDF
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default MyClaims;
