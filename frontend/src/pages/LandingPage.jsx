/**
 * @module pages/LandingPage
 * @description FindHub Editorial Landing Page following the Nike-inspired monochrome catalog & campaign system.
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, GitMerge, ShieldCheck, ShieldAlert, KeyRound } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import api from '../services/api';

const AGENTS = [
    {
        icon: Eye,
        name: 'VisionAgent',
        title: 'Pixel & Perceptual Hash',
        desc: 'Extracts dominant color palettes, 64-bit dHash fingerprints, and structural detail from every photo.',
    },
    {
        icon: GitMerge,
        name: 'MatcherAgent',
        title: '4-Signal Fusion',
        desc: 'Scores lost and found pairs across visual, semantic text, campus zone, and temporal causality.',
    },
    {
        icon: ShieldCheck,
        name: 'VerifierAgent',
        title: 'Ownership Challenge',
        desc: 'Generates non-obvious verification questions from hidden item attributes and scores answers.',
    },
    {
        icon: ShieldAlert,
        name: 'FraudGuardAgent',
        title: 'Anomaly Defense',
        desc: 'Detects competing claims, low-specificity guesses, and duplicate claim patterns in real time.',
    },
    {
        icon: KeyRound,
        name: 'RecoveryAgent',
        title: 'Handover & PDF Pass',
        desc: 'Issues a 6-character recovery pass, dispatches notifications, and generates official PDF letters.',
    },
];

const LandingPage = () => {
    const [featuredItems, setFeaturedItems] = useState([]);

    useEffect(() => {
        api.get('/v1/items?limit=3')
            .then((res) => {
                const list = Array.isArray(res.data?.items)
                    ? res.data.items
                    : Array.isArray(res.data)
                      ? res.data
                      : [];
                setFeaturedItems(list.slice(0, 3));
            })
            .catch(() => setFeaturedItems([]));
    }, []);

    return (
        <div className="min-h-screen bg-white text-[#111111] flex flex-col">
            <Sidebar />

            {/* Editorial Campaign Hero */}
            <section className="max-w-[1440px] w-full mx-auto px-6 md:px-12 pt-6 pb-12">
                <div className="relative bg-[#111111] text-white overflow-hidden min-h-[520px] md:min-h-[600px] flex flex-col justify-end p-8 md:p-16">
                    {/* Subtle architectural grid lines */}
                    <div
                        className="absolute inset-0 opacity-15 pointer-events-none"
                        style={{
                            backgroundImage:
                                'linear-gradient(to right, #39393b 1px, transparent 1px), linear-gradient(to bottom, #39393b 1px, transparent 1px)',
                            backgroundSize: '64px 64px',
                        }}
                    />

                    <div className="relative z-10 max-w-4xl">
                        <p className="text-xs md:text-sm font-medium uppercase tracking-[0.2em] text-[#9e9ea0] mb-4">
                            FindHub Campus • Multi-Agent AI Recovery
                        </p>
                        <h1 className="font-display-campaign text-6xl sm:text-8xl md:text-[96px] text-white mb-6">
                            NEVER LOSE<br />WHAT MATTERS.
                        </h1>
                        <p className="text-base md:text-lg text-[#cacacb] max-w-xl mb-8 leading-relaxed">
                            Five autonomous AI agents inspect photos, match lost and found reports across campus zones, verify ownership through targeted challenges, and issue instant handover passes.
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                            <Link to="/login" className="fh-btn-outline-image">
                                Launch Demo
                                <ArrowRight size={18} />
                            </Link>
                            <Link
                                to="/inventory"
                                className="inline-flex items-center justify-center gap-2 bg-transparent border border-[#4b4b4d] text-white font-medium text-base px-8 h-12 rounded-full hover:border-white transition-colors"
                            >
                                Browse Campus Items
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Featured Campus Catalog (3-up Flat Product Cards on #f5f5f5) */}
            {featuredItems.length > 0 && (
                <section className="max-w-[1440px] w-full mx-auto px-6 md:px-12 py-12">
                    <div className="flex items-end justify-between mb-6">
                        <div>
                            <h2 className="text-2xl md:text-[32px] font-medium tracking-tight text-[#111111]">
                                Latest Campus Reports
                            </h2>
                            <p className="text-sm text-[#707072] mt-1">
                                Real-time items indexed by VisionAgent & MatcherAgent
                            </p>
                        </div>
                        <Link to="/inventory" className="text-base font-medium underline text-[#111111]">
                            View All
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {featuredItems.map((item) => (
                            <Link key={item._id} to={`/item/${item._id}`} className="group block">
                                <div className="bg-[#f5f5f5] aspect-[4/3] w-full overflow-hidden relative">
                                    {item.images?.[0] ? (
                                        <img
                                            src={item.images[0]}
                                            alt={item.itemAttributes?.category}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[#9e9ea0] text-sm font-medium">
                                            NO IMAGE
                                        </div>
                                    )}
                                    <span className="absolute top-3 left-3 bg-white text-[#111111] border border-[#e5e5e5] text-xs font-medium px-3 py-1 rounded-full">
                                        {item.submissionType === 'lost' ? 'Lost Report' : 'Found Item'}
                                    </span>
                                </div>
                                <div className="pt-3 space-y-1">
                                    <div className="flex items-center gap-1.5 pb-1">
                                        <span className="w-3 h-3 rounded-full bg-[#111111]" />
                                        <span className="w-3 h-3 rounded-full bg-[#0a7281]" />
                                        <span className="w-3 h-3 rounded-full bg-[#9e9ea0]" />
                                    </div>
                                    <h3 className="text-base font-medium text-[#111111]">
                                        {item.itemAttributes?.category} — {item.trackingId}
                                    </h3>
                                    <p className="text-sm text-[#707072] line-clamp-1">
                                        {item.location?.zoneId?.zoneName || 'Campus Zone'} • {item.itemAttributes?.description}
                                    </p>
                                    <p
                                        className={`text-sm font-medium pt-0.5 ${
                                            item.submissionType === 'lost' ? 'text-[#d30005]' : 'text-[#007d48]'
                                        }`}
                                    >
                                        {item.submissionType === 'lost' ? 'Active Search' : 'Ready for Verification'}
                                    </p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* 5-Agent Mesh Architecture */}
            <section className="max-w-[1440px] w-full mx-auto px-6 md:px-12 py-12">
                <div className="flex items-end justify-between mb-8">
                    <div>
                        <h2 className="text-2xl md:text-[32px] font-medium tracking-tight text-[#111111]">
                            The 5-Agent Recovery Mesh
                        </h2>
                        <p className="text-sm text-[#707072] mt-1">
                            Autonomous collaboration from pixel ingestion to physical handover
                        </p>
                    </div>
                    <Link to="/agent-hub" className="text-base font-medium underline text-[#111111]">
                        Open Agent Mesh
                    </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {AGENTS.map((agent) => {
                        const Icon = agent.icon;
                        return (
                            <div key={agent.name} className="bg-[#f5f5f5] p-6 flex flex-col justify-between min-h-[220px]">
                                <div className="flex items-center justify-between">
                                    <Icon size={22} className="text-[#111111]" />
                                    <span className="text-[11px] font-medium text-[#007d48]">● Online</span>
                                </div>
                                <div className="mt-8">
                                    <p className="text-xs font-medium text-[#707072] uppercase tracking-wider">
                                        {agent.name}
                                    </p>
                                    <h3 className="text-base font-medium text-[#111111] mt-1">
                                        {agent.title}
                                    </h3>
                                    <p className="text-sm text-[#4b4b4d] mt-2 leading-relaxed">
                                        {agent.desc}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Footer */}
            <footer className="mt-auto border-t border-[#cacacb] bg-white">
                <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
                    <div>
                        <h4 className="text-sm font-medium text-[#111111] mb-4">Platform</h4>
                        <ul className="space-y-2.5 text-sm text-[#707072]">
                            <li><Link to="/inventory" className="hover:text-[#111111]">Browse Items</Link></li>
                            <li><Link to="/report" className="hover:text-[#111111]">Report Lost / Found</Link></li>
                            <li><Link to="/agent-hub" className="hover:text-[#111111]">Agent Mesh</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-sm font-medium text-[#111111] mb-4">Verification</h4>
                        <ul className="space-y-2.5 text-sm text-[#707072]">
                            <li><Link to="/my-claims" className="hover:text-[#111111]">My Claims</Link></li>
                            <li><Link to="/login" className="hover:text-[#111111]">Demo Access</Link></li>
                            <li><Link to="/register-visitor" className="hover:text-[#111111]">Visitor Pass</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-sm font-medium text-[#111111] mb-4">AI Pipeline</h4>
                        <ul className="space-y-2.5 text-sm text-[#707072]">
                            <li>Pixel Palette & dHash</li>
                            <li>Spatial-Temporal Fusion</li>
                            <li>FraudGuard Defense</li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-sm font-medium text-[#111111] mb-4">Campus Desk</h4>
                        <ul className="space-y-2.5 text-sm text-[#707072]">
                            <li>Central Library Desk</li>
                            <li>Academic Block A</li>
                            <li>Student Cafeteria</li>
                        </ul>
                    </div>
                </div>
                <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-6 border-t border-[#e5e5e5] flex flex-col sm:flex-row items-center justify-between text-[11px] text-[#707072]">
                    <span>© 2026 FindHub Campus AI. All rights reserved.</span>
                    <span>Campus Life • Image Intelligence • Multi-Agent Collaboration</span>
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;
