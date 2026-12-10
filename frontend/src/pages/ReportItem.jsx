/**
 * @module pages/ReportItem
 * @description FindHub Report Item page in crisp Nike-inspired layout with live VisionAgent telemetry.
 */

import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import Layout from '../components/Layout';
import { ArrowLeft, Loader2, Upload, X } from 'lucide-react';

const CATEGORIES = [
    'Electronics',
    'Bags',
    'Accessories',
    'Keys',
    'Documents',
    'Books',
    'Clothing',
    'Sports Equipment',
    'Other',
];

const ReportItem = () => {
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [zones, setZones] = useState([]);
    const [imagePreviews, setImagePreviews] = useState([]);
    const [visionTelemetry, setVisionTelemetry] = useState(null);
    const [visionAnalyzing, setVisionAnalyzing] = useState(false);

    const [formData, setFormData] = useState({
        type: 'found',
        title: '',
        category: 'Electronics',
        color: '',
        material: '',
        description: '',
        zoneName: '',
        date: new Date().toISOString().split('T')[0],
        images: [],
    });

    useEffect(() => {
        api.get('/v1/zones')
            .then((res) => {
                const list = Array.isArray(res.data?.zones)
                    ? res.data.zones
                    : Array.isArray(res.data)
                      ? res.data
                      : [];
                setZones(list);
                if (list.length > 0) {
                    setFormData((prev) => ({ ...prev, zoneName: list[0].zoneName }));
                }
            })
            .catch((err) => console.error('Failed to fetch zones:', err));
    }, []);

    const handleImageUpload = (e) => {
        const files = Array.from(e.target.files || []);
        const valid = files.filter((f) => f.type.startsWith('image/')).slice(0, 5 - formData.images.length);
        if (valid.length === 0) return;

        valid.forEach((file) => {
            const reader = new FileReader();
            reader.onload = (ev) => setImagePreviews((prev) => [...prev, ev.target.result]);
            reader.readAsDataURL(file);
        });

        setFormData((prev) => ({ ...prev, images: [...prev.images, ...valid] }));

        if (valid[0]) {
            setVisionAnalyzing(true);
            const vData = new FormData();
            vData.append('image', valid[0]);
            api.post('/v1/agents/analyze-image', vData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            })
                .then((res) => setVisionTelemetry(res.data))
                .catch(() => setVisionTelemetry(null))
                .finally(() => setVisionAnalyzing(false));
        }
    };

    const removeImage = (idx) => {
        setFormData((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }));
        setImagePreviews((prev) => prev.filter((_, i) => i !== idx));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const selectedZone = zones.find((z) => z.zoneName === formData.zoneName);
        if (!selectedZone) {
            setError('Please select a campus zone.');
            return;
        }
        if ((formData.description || formData.title).trim().length < 10) {
            setError('Please enter a description of at least 10 characters.');
            return;
        }

        setLoading(true);
        try {
            const uploadedUrls = [];
            for (const file of formData.images) {
                const fd = new FormData();
                fd.append('image', file);
                const upRes = await api.post('/v1/uploads/image', fd, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
                if (upRes.data?.image?.url) uploadedUrls.push(upRes.data.image.url);
            }

            const payload = {
                submissionType: formData.type,
                itemAttributes: {
                    category: formData.category,
                    color: formData.color || visionTelemetry?.signature?.dominantColors?.[0]?.name || '',
                    material: formData.material || '',
                    description: formData.description.trim() || `${formData.title} — ${formData.category}`,
                },
                location: {
                    type: 'Point',
                    coordinates: selectedZone.geoBoundary?.coordinates?.[0]?.[0] || [76.9006, 10.9027],
                    zoneId: selectedZone._id,
                },
                timeMetadata: {
                    lostOrFoundAt: new Date(formData.date).toISOString(),
                    reportedAt: new Date().toISOString(),
                },
                isAnonymous: false,
                images: uploadedUrls,
            };

            const res = await api.post('/v1/items', payload);
            navigate(res.data?._id ? `/item/${res.data._id}` : '/dashboard');
        } catch (err) {
            setError(err.response?.data?.error || err.response?.data?.message || 'Failed to submit report');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Layout>
            <div className="max-w-3xl mx-auto px-6 py-10">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#707072] hover:text-[#111111] mb-6"
                >
                    <ArrowLeft size={16} />
                    Back
                </button>

                <div className="pb-6 border-b border-[#e5e5e5] mb-8">
                    <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#707072] mb-2">
                        FindHub Report
                    </p>
                    <h1 className="text-3xl font-medium text-[#111111]">
                        Submit a Lost or Found Item
                    </h1>
                    <p className="text-sm text-[#707072] mt-1">
                        VisionAgent &amp; MatcherAgent automatically index and scan for counterpart matches on submission.
                    </p>
                </div>

                {error && (
                    <div className="p-4 bg-[#f5f5f5] border-l-4 border-[#d30005] text-[#d30005] text-sm font-medium mb-6">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Type */}
                    <div>
                        <label className="block text-sm font-medium text-[#111111] mb-2">Report Type</label>
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                { id: 'found', label: 'I Found an Item' },
                                { id: 'lost', label: 'I Lost an Item' },
                            ].map((opt) => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setFormData((p) => ({ ...p, type: opt.id }))}
                                    className={formData.type === opt.id ? 'fh-chip-active py-3' : 'fh-chip py-3'}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Category & Zone */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-[#111111] mb-2">Category</label>
                            <select
                                value={formData.category}
                                onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
                                className="w-full h-12 px-4 bg-[#f5f5f5] text-[#111111] rounded-[24px] outline-none focus:ring-2 focus:ring-[#111111]"
                            >
                                {CATEGORIES.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[#111111] mb-2">Campus Zone</label>
                            <select
                                value={formData.zoneName}
                                onChange={(e) => setFormData((p) => ({ ...p, zoneName: e.target.value }))}
                                className="w-full h-12 px-4 bg-[#f5f5f5] text-[#111111] rounded-[24px] outline-none focus:ring-2 focus:ring-[#111111]"
                            >
                                {zones.map((z) => (
                                    <option key={z._id} value={z.zoneName}>{z.zoneName}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Color, Material, Date */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-[#111111] mb-2">Color</label>
                            <input
                                type="text"
                                value={formData.color}
                                onChange={(e) => setFormData((p) => ({ ...p, color: e.target.value }))}
                                placeholder="e.g. Cobalt Blue"
                                className="w-full h-12 px-4 bg-[#f5f5f5] text-[#111111] rounded-[24px] outline-none focus:bg-white focus:ring-2 focus:ring-[#111111]"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#111111] mb-2">Material</label>
                            <input
                                type="text"
                                value={formData.material}
                                onChange={(e) => setFormData((p) => ({ ...p, material: e.target.value }))}
                                placeholder="e.g. Titanium / Canvas"
                                className="w-full h-12 px-4 bg-[#f5f5f5] text-[#111111] rounded-[24px] outline-none focus:bg-white focus:ring-2 focus:ring-[#111111]"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[#111111] mb-2">Date</label>
                            <input
                                type="date"
                                value={formData.date}
                                onChange={(e) => setFormData((p) => ({ ...p, date: e.target.value }))}
                                className="w-full h-12 px-4 bg-[#f5f5f5] text-[#111111] rounded-[24px] outline-none focus:bg-white focus:ring-2 focus:ring-[#111111]"
                            />
                        </div>
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-medium text-[#111111] mb-2">
                            Detailed Description (min 10 chars)
                        </label>
                        <textarea
                            rows={4}
                            value={formData.description}
                            onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                            placeholder="Include brand, stickers, case details, or nearby landmarks..."
                            className="w-full p-4 bg-[#f5f5f5] text-[#111111] rounded-[24px] outline-none focus:bg-white focus:ring-2 focus:ring-[#111111] resize-none"
                            required
                        />
                    </div>

                    {/* Photo Upload + Live VisionAgent Telemetry */}
                    <div>
                        <label className="block text-sm font-medium text-[#111111] mb-2">Item Photos</label>
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className="bg-[#f5f5f5] border border-dashed border-[#cacacb] p-8 text-center cursor-pointer hover:border-[#111111] transition-colors"
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleImageUpload}
                                className="hidden"
                            />
                            <Upload size={24} className="mx-auto mb-2 text-[#111111]" />
                            <p className="text-sm font-medium text-[#111111]">Click to upload photos (max 5)</p>
                            <p className="text-xs text-[#707072] mt-1">VisionAgent extracts colors &amp; perceptual hash automatically</p>
                        </div>

                        {imagePreviews.length > 0 && (
                            <div className="grid grid-cols-5 gap-3 mt-4">
                                {imagePreviews.map((src, i) => (
                                    <div key={i} className="relative aspect-square bg-[#f5f5f5]">
                                        <img src={src} alt="" className="w-full h-full object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => removeImage(i)}
                                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#111111] text-white flex items-center justify-center"
                                        >
                                            <X size={12} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {(visionAnalyzing || visionTelemetry) && (
                            <div className="mt-4 bg-[#f5f5f5] p-4 space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium text-[#111111]">VisionAgent Live Telemetry</span>
                                    {visionAnalyzing ? (
                                        <span className="text-[#707072]">Analyzing pixels...</span>
                                    ) : (
                                        <span className="font-mono text-[#007d48]">
                                            dHash: {visionTelemetry.signature.dHash} • {visionTelemetry.latencyMs}ms
                                        </span>
                                    )}
                                </div>
                                {visionTelemetry && (
                                    <div className="flex flex-wrap gap-3 pt-1">
                                        {visionTelemetry.signature.dominantColors.map((c, idx) => (
                                            <span key={idx} className="inline-flex items-center gap-1.5 text-xs text-[#111111]">
                                                <span
                                                    className="w-3 h-3 rounded-full border border-[#cacacb]"
                                                    style={{ backgroundColor: c.hex }}
                                                />
                                                {c.name} ({c.percentage}%)
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <button type="submit" disabled={loading} className="fh-btn-primary w-full">
                        {loading ? (
                            <>
                                <Loader2 size={18} className="animate-spin" />
                                Indexing &amp; Running MatcherAgent...
                            </>
                        ) : (
                            'Submit Report & Run AI Match'
                        )}
                    </button>
                </form>
            </div>
        </Layout>
    );
};

export default ReportItem;
