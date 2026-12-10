/**
 * @module pages/SubmitClaim
 * @description FindHub Ownership Verification & Claim page in Nike-inspired layout.
 */

import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import Layout from '../components/Layout';
import { ArrowLeft, CheckCircle, Loader2, ShieldCheck } from 'lucide-react';

const SubmitClaim = () => {
    const { itemId } = useParams();
    const navigate = useNavigate();

    const [item, setItem] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState({});
    const [extraProof, setExtraProof] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                const [itemRes, qRes] = await Promise.all([
                    api.get(`/v1/items/${itemId}`),
                    api.get(`/v1/agents/verification-questions/${itemId}`).catch(() => ({ data: { questions: [] } })),
                ]);
                setItem(itemRes.data);
                setQuestions(qRes.data?.questions || []);
            } catch {
                setError('Item not found');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [itemId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const formattedAnswers = questions
            .map((q) => ({ questionId: q.id, answer: (answers[q.id] || '').trim() }))
            .filter((a) => a.answer.length > 0);

        const proofs = extraProof.trim() ? [extraProof.trim()] : [];
        if (formattedAnswers.length === 0 && proofs.length === 0) {
            setError('Please answer at least one verification question or provide ownership proof.');
            return;
        }

        setSubmitting(true);
        try {
            const res = await api.post('/v1/agents/verify-claim', {
                itemId,
                answers: formattedAnswers,
                ownershipProofs: proofs,
            });
            setResult(res.data);
        } catch (err) {
            setError(err.response?.data?.error || err.response?.data?.message || 'Verification failed');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <Layout>
                <div className="max-w-4xl mx-auto px-6 py-16 text-center text-sm text-[#707072]">
                    Loading VerifierAgent challenge...
                </div>
            </Layout>
        );
    }

    if (result) {
        const score = result.verification?.score ?? 0;
        const pass = result.handoverPass;
        const fraud = result.fraudGuard;
        const claimId = result.claim?._id;
        const apiBase = import.meta.env.VITE_API_URL
            ? import.meta.env.VITE_API_URL.replace(/\/$/, '')
            : import.meta.env.PROD
              ? ''
              : 'http://localhost:3000';

        return (
            <Layout>
                <div className="max-w-2xl mx-auto px-6 py-16 space-y-8">
                    <div className="space-y-2">
                        <div className="inline-flex items-center gap-2 text-sm font-medium text-[#007d48]">
                            <CheckCircle size={18} />
                            Multi-Agent Verification Complete
                        </div>
                        <h1 className="text-3xl font-medium text-[#111111]">
                            {pass ? 'Ownership Verified — Handover Pass Issued' : 'Claim Queued for Admin Review'}
                        </h1>
                        <p className="text-sm text-[#707072]">
                            VerifierAgent Score: <span className="text-[#111111] font-medium">{score}%</span> • FraudGuard Risk:{' '}
                            <span className="text-[#111111] font-medium">{fraud?.riskLevel || 'LOW'}</span>
                        </p>
                    </div>

                    {pass && (
                        <div className="bg-[#f5f5f5] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border-l-4 border-[#007d48]">
                            <div className="space-y-2">
                                <p className="text-xs font-medium uppercase tracking-wider text-[#707072]">
                                    RecoveryAgent Handover Pass
                                </p>
                                <p className="text-4xl font-mono font-semibold text-[#111111] tracking-widest">
                                    {pass.code}
                                </p>
                                <p className="text-sm text-[#4b4b4d]">
                                    Pickup Zone: <span className="text-[#111111] font-medium">{pass.pickupZone}</span>
                                </p>
                                {claimId && (
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            const pdfRes = await api.get(`/v1/claims/${claimId}/handover-pdf`, { responseType: 'blob' });
                                            const url = URL.createObjectURL(new Blob([pdfRes.data], { type: 'application/pdf' }));
                                            const a = document.createElement('a');
                                            a.href = url;
                                            a.download = `findhub-handover-${pass.code}.pdf`;
                                            a.click();
                                            URL.revokeObjectURL(url);
                                        }}
                                        className="fh-btn-primary mt-2"
                                    >
                                        Download Handover PDF
                                    </button>
                                )}
                            </div>
                            {/* Deterministic QR Matrix Visual */}
                            <div className="bg-white p-3 border border-[#e5e5e5] flex-shrink-0">
                                <svg width="88" height="88" viewBox="0 0 11 11" shapeRendering="crispEdges" aria-label="Handover Pass QR">
                                    <rect width="11" height="11" fill="#ffffff" />
                                    {Array.from({ length: 121 }).map((_, idx) => {
                                        const x = idx % 11;
                                        const y = Math.floor(idx / 11);
                                        const isCorner = (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7);
                                        const bit = isCorner || ((pass.code.charCodeAt(idx % pass.code.length) + x * 7 + y * 13) % 3 === 0);
                                        return bit ? <rect key={idx} x={x} y={y} width="1" height="1" fill="#111111" /> : null;
                                    })}
                                </svg>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-wrap gap-3">
                        <Link to="/my-claims" className="fh-btn-primary">
                            View My Claims
                        </Link>
                        <Link to="/agent-hub" className="fh-btn-secondary">
                            Inspect Agent Trace
                        </Link>
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="max-w-5xl mx-auto px-6 py-10">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#707072] hover:text-[#111111] mb-6"
                >
                    <ArrowLeft size={16} />
                    Back
                </button>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    {/* Item Preview */}
                    <div className="lg:col-span-5 space-y-4">
                        <div className="bg-[#f5f5f5] aspect-square overflow-hidden">
                            {item?.images?.[0] ? (
                                <img src={item.images[0]} alt="" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-[#9e9ea0] text-sm">
                                    NO PHOTO
                                </div>
                            )}
                        </div>
                        <div>
                            <p className="text-xs text-[#707072]">{item?.trackingId}</p>
                            <h2 className="text-xl font-medium text-[#111111]">{item?.itemAttributes?.category}</h2>
                            <p className="text-sm text-[#4b4b4d] mt-1">{item?.itemAttributes?.description}</p>
                        </div>
                    </div>

                    {/* VerifierAgent Challenge Form */}
                    <div className="lg:col-span-7 space-y-6">
                        <div className="pb-4 border-b border-[#e5e5e5]">
                            <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#707072] mb-1">
                                VerifierAgent Ownership Challenge
                            </p>
                            <h1 className="text-2xl font-medium text-[#111111]">
                                Answer to prove ownership
                            </h1>
                        </div>

                        {error && (
                            <div className="p-4 bg-[#f5f5f5] border-l-4 border-[#d30005] text-[#d30005] text-sm">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            {questions.map((q, idx) => (
                                <div key={q.id}>
                                    <label className="block text-sm font-medium text-[#111111] mb-2">
                                        {idx + 1}. {q.prompt}
                                    </label>
                                    <input
                                        type="text"
                                        value={answers[q.id] || ''}
                                        onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                                        placeholder={q.hint}
                                        className="w-full h-12 px-4 bg-[#f5f5f5] text-[#111111] rounded-[24px] outline-none focus:bg-white focus:ring-2 focus:ring-[#111111]"
                                    />
                                </div>
                            ))}

                            <div>
                                <label className="block text-sm font-medium text-[#111111] mb-2">
                                    Additional Proof / Serial / Receipt Note (Optional)
                                </label>
                                <textarea
                                    rows={3}
                                    value={extraProof}
                                    onChange={(e) => setExtraProof(e.target.value)}
                                    placeholder="Any additional proof details..."
                                    className="w-full p-4 bg-[#f5f5f5] text-[#111111] rounded-[24px] outline-none focus:bg-white focus:ring-2 focus:ring-[#111111] resize-none"
                                />
                            </div>

                            <button type="submit" disabled={submitting} className="fh-btn-primary w-full">
                                {submitting ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin" />
                                        Running VerifierAgent &amp; FraudGuard...
                                    </>
                                ) : (
                                    <>
                                        <ShieldCheck size={18} />
                                        Verify Ownership &amp; Submit Claim
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default SubmitClaim;
