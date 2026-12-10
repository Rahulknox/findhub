/**
 * @module pages/ItemDetails
 * @description FindHub PDP (Item Detail Page) in Nike-inspired layout with VisionAgent & MatcherAgent insights.
 */

import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { ArrowLeft, ChevronDown, ChevronUp, Cpu, ShieldCheck } from 'lucide-react';

const ItemDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [item, setItem] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeImg, setActiveImg] = useState(0);
    const [insights, setInsights] = useState({ visualSignature: null, matches: [] });
    const [scanning, setScanning] = useState(false);
    const [openRow, setOpenRow] = useState('details');

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const res = await api.get(`/v1/items/${id}`);
                setItem(res.data);
                const insRes = await api.get(`/v1/agents/item-insights/${id}`).catch(() => null);
                if (insRes?.data) setInsights(insRes.data);
            } catch (err) {
                console.error('Failed to load item:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, [id]);

    const handleRunAgentScan = async () => {
        setScanning(true);
        try {
            const res = await api.post(`/v1/agents/match/${id}`);
            setInsights({
                visualSignature: res.data.visualSignature,
                matches: (res.data.matches || []).map((m) => ({
                    _id: m.item._id,
                    lostItemId: item.submissionType === 'lost' ? item : m.item,
                    foundItemId: item.submissionType === 'found' ? item : m.item,
                    similarityScore: m.similarityScore,
                    featureBreakdown: m.featureBreakdown,
                })),
            });
        } catch (err) {
            console.error('Agent scan failed:', err);
        } finally {
            setScanning(false);
        }
    };

    if (loading) {
        return (
            <Layout>
                <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
                    <div className="lg:col-span-7 bg-[#f5f5f5] aspect-square animate-pulse" />
                    <div className="lg:col-span-5 space-y-4">
                        <div className="h-8 bg-[#f5f5f5] w-2/3 animate-pulse" />
                        <div className="h-5 bg-[#f5f5f5] w-1/2 animate-pulse" />
                        <div className="h-32 bg-[#f5f5f5] w-full animate-pulse" />
                    </div>
                </div>
            </Layout>
        );
    }

    if (!item) {
        return (
            <Layout>
                <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-20 text-center">
                    <h1 className="text-2xl font-medium text-[#111111] mb-4">Item Not Found</h1>
                    <Link to="/inventory" className="fh-btn-primary">
                        Browse Catalog
                    </Link>
                </div>
            </Layout>
        );
    }

    const images = item.images?.length ? item.images : [];
    const zoneName = item.location?.zoneId?.zoneName || 'Campus Zone';

    return (
        <Layout>
            <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-8">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#707072] hover:text-[#111111] mb-6"
                >
                    <ArrowLeft size={16} />
                    Back to Catalog
                </button>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                    {/* Left: Vertical Thumbnail Rail + Square #f5f5f5 Stage */}
                    <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
                        {images.length > 1 && (
                            <div className="flex sm:flex-col gap-2 overflow-x-auto">
                                {images.map((src, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setActiveImg(idx)}
                                        className={`w-16 h-16 bg-[#f5f5f5] flex-shrink-0 overflow-hidden border ${
                                            activeImg === idx ? 'border-[#111111]' : 'border-transparent'
                                        }`}
                                    >
                                        <img src={src} alt="" className="w-full h-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                        <div className="flex-1 bg-[#f5f5f5] aspect-square overflow-hidden relative">
                            {images[activeImg] ? (
                                <img
                                    src={images[activeImg]}
                                    alt={item.itemAttributes?.category}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-[#9e9ea0] text-sm">
                                    NO PHOTO PROVIDED
                                </div>
                            )}
                            <span className="absolute top-4 left-4 bg-white text-[#111111] border border-[#e5e5e5] text-xs font-medium px-3 py-1 rounded-full">
                                {item.submissionType === 'lost' ? 'Lost Report' : 'Found Item'}
                            </span>
                        </div>
                    </div>

                    {/* Right: PDP Metadata, CTAs, VisionAgent & MatcherAgent */}
                    <div className="lg:col-span-5 space-y-6">
                        <div>
                            <p className="text-sm font-medium text-[#707072]">
                                {item.itemAttributes?.category} • {zoneName}
                            </p>
                            <h1 className="text-3xl font-medium text-[#111111] mt-1">
                                {item.trackingId}
                            </h1>
                            <p
                                className={`text-base font-medium mt-2 ${
                                    item.submissionType === 'lost' ? 'text-[#d30005]' : 'text-[#007d48]'
                                }`}
                            >
                                {item.submissionType === 'lost'
                                    ? 'Active Lost Search'
                                    : 'Available for Ownership Verification'}
                            </p>
                        </div>

                        <p className="text-base text-[#39393b] leading-relaxed">
                            {item.itemAttributes?.description}
                        </p>

                        {/* VisionAgent Color Swatch Dots */}
                        {insights.visualSignature && (
                            <div className="bg-[#f5f5f5] p-4 space-y-3">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium text-[#111111]">VisionAgent Pixel Signature</span>
                                    <span className="font-mono text-[#707072]">
                                        dHash: {insights.visualSignature.dHash}
                                    </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                    {insights.visualSignature.dominantColors?.map((c, i) => (
                                        <div key={i} className="flex items-center gap-2 text-xs text-[#111111]">
                                            <span
                                                className="w-3.5 h-3.5 rounded-full border border-[#cacacb]"
                                                style={{ backgroundColor: c.hex }}
                                            />
                                            <span>{c.name} ({c.percentage}%)</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Primary & Secondary Pill CTAs */}
                        <div className="space-y-3 pt-2">
                            {user ? (
                                <Link to={`/claim/${item._id}`} className="fh-btn-primary w-full">
                                    <ShieldCheck size={18} />
                                    Verify Ownership &amp; Claim
                                </Link>
                            ) : (
                                <Link to="/login" className="fh-btn-primary w-full">
                                    Sign In to Verify Ownership
                                </Link>
                            )}
                            <button
                                type="button"
                                onClick={handleRunAgentScan}
                                disabled={scanning}
                                className="fh-btn-secondary w-full"
                            >
                                <Cpu size={18} />
                                {scanning ? 'Running 5-Agent Match Scan...' : 'Run Multi-Agent Match Scan'}
                            </button>
                        </div>

                        {/* MatcherAgent Results */}
                        {insights.matches?.length > 0 && (
                            <div className="pt-4 border-t border-[#e5e5e5] space-y-3">
                                <h3 className="text-sm font-medium uppercase tracking-wider text-[#707072]">
                                    MatcherAgent Top Candidates
                                </h3>
                                {insights.matches.map((m, idx) => {
                                    const counterpart = item.submissionType === 'lost' ? m.foundItemId : m.lostItemId;
                                    if (!counterpart || counterpart._id === item._id) return null;
                                    const pct = Math.round((m.similarityScore || 0) * 100);
                                    return (
                                        <div key={idx} className="bg-[#f5f5f5] p-4 space-y-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <div>
                                                    <p className="text-sm font-medium text-[#111111]">
                                                        {counterpart.trackingId} — {counterpart.itemAttributes?.category}
                                                    </p>
                                                    <p className="text-xs text-[#707072] line-clamp-1">
                                                        {counterpart.itemAttributes?.description}
                                                    </p>
                                                </div>
                                                <span className="text-sm font-medium text-[#007d48]">
                                                    {pct}% Match
                                                </span>
                                            </div>
                                            {m.featureBreakdown && (
                                                <div className="grid grid-cols-4 gap-2 text-[11px]">
                                                    {[
                                                        { label: 'Visual', val: m.featureBreakdown.image },
                                                        { label: 'Semantic', val: m.featureBreakdown.text },
                                                        { label: 'Zone', val: m.featureBreakdown.location },
                                                        { label: 'Time', val: m.featureBreakdown.time },
                                                    ].map((s) => (
                                                        <div key={s.label}>
                                                            <div className="flex justify-between text-[#707072] mb-1">
                                                                <span>{s.label}</span>
                                                                <span className="text-[#111111] font-medium">
                                                                    {Math.round((s.val || 0) * 100)}%
                                                                </span>
                                                            </div>
                                                            <div className="h-1 bg-[#e5e5e5] overflow-hidden">
                                                                <div
                                                                    className="h-full bg-[#111111]"
                                                                    style={{ width: `${Math.round((s.val || 0) * 100)}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            <Link
                                                to={`/item/${counterpart._id}`}
                                                className="inline-block text-xs font-medium underline text-[#111111]"
                                            >
                                                Inspect Counterpart →
                                            </Link>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Nike PDP Disclosure Rows */}
                        <div className="border-t border-[#cacacb] divide-y divide-[#cacacb]">
                            <div>
                                <button
                                    type="button"
                                    onClick={() => setOpenRow(openRow === 'details' ? '' : 'details')}
                                    className="w-full py-5 flex items-center justify-between text-base font-medium text-[#111111]"
                                >
                                    <span>Item Attributes &amp; Metadata</span>
                                    {openRow === 'details' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                </button>
                                {openRow === 'details' && (
                                    <div className="pb-5 text-sm text-[#4b4b4d] space-y-1.5">
                                        <p>Color: <span className="text-[#111111] font-medium">{item.itemAttributes?.color || 'Not specified'}</span></p>
                                        <p>Material: <span className="text-[#111111] font-medium">{item.itemAttributes?.material || 'Not specified'}</span></p>
                                        <p>Campus Zone: <span className="text-[#111111] font-medium">{zoneName}</span></p>
                                        <p>Reported: <span className="text-[#111111] font-medium">{new Date(item.timeMetadata?.lostOrFoundAt || item.createdAt).toLocaleString()}</span></p>
                                    </div>
                                )}
                            </div>
                            <div>
                                <button
                                    type="button"
                                    onClick={() => setOpenRow(openRow === 'recovery' ? '' : 'recovery')}
                                    className="w-full py-5 flex items-center justify-between text-base font-medium text-[#111111]"
                                >
                                    <span>Ownership Verification &amp; Handover</span>
                                    {openRow === 'recovery' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                </button>
                                {openRow === 'recovery' && (
                                    <div className="pb-5 text-sm text-[#4b4b4d] leading-relaxed">
                                        FindHub&apos;s VerifierAgent generates 3 item-specific questions. High-confidence claims cleared by FraudGuardAgent receive an instant 6-character Recovery Pass and downloadable PDF certificate.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default ItemDetails;
