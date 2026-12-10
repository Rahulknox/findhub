/**
 * @module pages/AgentHub
 * @description FindHub Multi-Agent Command Center in crisp Nike-inspired monochrome editorial layout.
 */

import React, { useEffect, useState } from 'react';
import {
    Eye,
    GitMerge,
    ShieldCheck,
    ShieldAlert,
    KeyRound,
    Upload,
    RefreshCw,
    ArrowRight,
} from 'lucide-react';
import Layout from '../components/Layout';
import api from '../services/api';

const AGENT_ICONS = {
    VisionAgent: Eye,
    MatcherAgent: GitMerge,
    VerifierAgent: ShieldCheck,
    FraudGuardAgent: ShieldAlert,
    RecoveryAgent: KeyRound,
};

const AgentHub = () => {
    const [agents, setAgents] = useState([]);
    const [runs, setRuns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [visionLoading, setVisionLoading] = useState(false);
    const [visionResult, setVisionResult] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [visionError, setVisionError] = useState('');

    const fetchRuns = async () => {
        setLoading(true);
        try {
            const res = await api.get('/v1/agents/runs');
            setAgents(res.data.agents || []);
            setRuns(res.data.runs || []);
        } catch (err) {
            console.error('Failed to fetch agent runs:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleTriggerDemoRun = async () => {
        setLoading(true);
        try {
            const itemsRes = await api.get('/v1/items?limit=1');
            const firstItem = (itemsRes.data?.items || itemsRes.data || [])[0];
            if (firstItem?._id) {
                await api.post(`/v1/agents/match/${firstItem._id}`);
            }
            await fetchRuns();
        } catch (err) {
            console.error('Demo pipeline trigger failed:', err);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRuns();
    }, []);

    const handleImageInspect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setVisionError('');
        setVisionLoading(true);
        setPreviewUrl(URL.createObjectURL(file));

        try {
            const formData = new FormData();
            formData.append('image', file);
            const res = await api.post('/v1/agents/analyze-image', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setVisionResult(res.data);
        } catch (err) {
            setVisionError(err.response?.data?.message || 'Image analysis failed');
        } finally {
            setVisionLoading(false);
        }
    };

    return (
        <Layout>
            <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-10 space-y-12">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#e5e5e5]">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#707072] mb-2">
                            FindHub Multi-Agent Mesh
                        </p>
                        <h1 className="text-3xl md:text-4xl font-medium tracking-tight text-[#111111]">
                            Autonomous Agent Command Center
                        </h1>
                        <p className="text-sm text-[#707072] mt-1">
                            Real-time collaboration across Vision, Spatial-Temporal Matching, Ownership Verification, Fraud Defense, and Recovery.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <button type="button" onClick={handleTriggerDemoRun} className="fh-btn-primary">
                            Run Live Match Pipeline
                        </button>
                        <button type="button" onClick={fetchRuns} className="fh-btn-secondary">
                            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                            Refresh Telemetry
                        </button>
                    </div>
                </div>

                {/* 5-Agent Topology */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {agents.map((ag) => {
                        const Icon = AGENT_ICONS[ag.name] || Eye;
                        return (
                            <div key={ag.name} className="bg-[#f5f5f5] p-5 flex flex-col justify-between min-h-[160px]">
                                <div className="flex items-center justify-between">
                                    <Icon size={20} className="text-[#111111]" />
                                    <span className="text-[11px] font-medium text-[#007d48] uppercase">
                                        ● {ag.status}
                                    </span>
                                </div>
                                <div className="mt-6">
                                    <h3 className="text-base font-medium text-[#111111]">{ag.name}</h3>
                                    <p className="text-xs text-[#707072] mt-1 leading-relaxed">{ag.role}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* VisionAgent Pixel & Perceptual Hash Lab */}
                <section className="border-t border-[#e5e5e5] pt-10">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                        <div>
                            <h2 className="text-2xl font-medium text-[#111111]">
                                VisionAgent Pixel &amp; dHash Lab
                            </h2>
                            <p className="text-sm text-[#707072] mt-1">
                                Upload any photo to inspect extracted dominant colors, 64-bit dHash fingerprint, edge complexity, and lighting.
                            </p>
                        </div>
                        <label className="cursor-pointer fh-btn-primary">
                            <Upload size={16} />
                            {visionLoading ? 'Analyzing Pixels...' : 'Analyze Image'}
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageInspect}
                                className="hidden"
                                disabled={visionLoading}
                            />
                        </label>
                    </div>

                    {visionError && (
                        <div className="p-4 bg-[#f5f5f5] border-l-4 border-[#d30005] text-[#d30005] text-sm mb-4">
                            {visionError}
                        </div>
                    )}

                    {visionResult ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                            {previewUrl && (
                                <div className="bg-[#f5f5f5] aspect-[4/3] overflow-hidden">
                                    <img src={previewUrl} alt="Analyzed" className="w-full h-full object-cover" />
                                </div>
                            )}
                            <div className="md:col-span-2 space-y-6">
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    {[
                                        { label: 'Engine', value: visionResult.signature.engine },
                                        { label: '64-bit dHash', value: visionResult.signature.dHash },
                                        {
                                            label: 'Lighting / Detail',
                                            value: `${visionResult.signature.lighting} / ${visionResult.signature.detailLevel}`,
                                        },
                                        {
                                            label: 'Size & Latency',
                                            value: `${visionResult.signature.width}×${visionResult.signature.height} (${visionResult.latencyMs}ms)`,
                                        },
                                    ].map((stat) => (
                                        <div key={stat.label} className="bg-[#f5f5f5] p-4">
                                            <p className="text-xs text-[#707072]">{stat.label}</p>
                                            <p className="text-sm font-medium text-[#111111] mt-1 truncate capitalize">
                                                {stat.value}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wider text-[#707072] mb-3">
                                        Extracted Dominant Color Palette
                                    </p>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        {visionResult.signature.dominantColors.map((c, idx) => (
                                            <div key={idx} className="bg-[#f5f5f5] p-3 flex items-center gap-3">
                                                <span
                                                    className="w-6 h-6 rounded-full border border-[#cacacb] flex-shrink-0"
                                                    style={{ backgroundColor: c.hex }}
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-xs font-medium text-[#111111] truncate">{c.name}</p>
                                                    <p className="text-[11px] text-[#707072] font-mono">
                                                        {c.hex} • {c.percentage}%
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-[#f5f5f5] p-12 text-center text-sm text-[#707072]">
                            Upload any item photo to watch VisionAgent compute pixel vectors and perceptual hashes in milliseconds.
                        </div>
                    )}
                </section>

                {/* Collaboration Traces */}
                <section className="border-t border-[#e5e5e5] pt-10">
                    <h2 className="text-2xl font-medium text-[#111111] mb-6">
                        Multi-Agent Collaboration Traces
                    </h2>

                    {runs.length === 0 ? (
                        <p className="text-sm text-[#707072]">No agent runs recorded yet.</p>
                    ) : (
                        <div className="divide-y divide-[#e5e5e5] border-y border-[#e5e5e5]">
                            {runs.map((run) => (
                                <div key={run.runId} className="py-6 space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-3">
                                            <span className="px-3 py-1 rounded-full bg-[#111111] text-white text-xs font-mono">
                                                {run.runId}
                                            </span>
                                            <span className="text-xs uppercase tracking-wider text-[#707072] font-medium">
                                                {run.trigger.replace('_', ' ')}
                                            </span>
                                            {run.trackingId && (
                                                <span className="text-xs font-mono bg-[#f5f5f5] px-2.5 py-1 text-[#111111]">
                                                    {run.trackingId}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-4 text-xs">
                                            <span className="font-medium text-[#007d48]">{run.outcome}</span>
                                            <span className="text-[#707072]">{run.totalLatencyMs}ms</span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                        {run.steps.map((step, i) => (
                                            <div key={i} className="bg-[#f5f5f5] p-4 flex flex-col justify-between gap-2">
                                                <div>
                                                    <div className="flex items-center justify-between text-xs mb-1.5">
                                                        <span className="font-medium text-[#111111]">{step.agent}</span>
                                                        <span className="text-[#707072] font-mono">
                                                            {Math.round(step.confidence * 100)}% • {step.latencyMs}ms
                                                        </span>
                                                    </div>
                                                    <p className="text-xs font-medium text-[#39393b]">{step.action}</p>
                                                    <p className="text-xs text-[#707072] mt-1 leading-relaxed">{step.summary}</p>
                                                </div>
                                                {step.handoffTo && (
                                                    <div className="flex items-center gap-1 text-[11px] font-medium text-[#111111] pt-2 border-t border-[#e5e5e5]">
                                                        <ArrowRight size={12} /> Handoff to {step.handoffTo}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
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

export default AgentHub;
