/**
 * @module pages/ItemInventory
 * @description FindHub Catalog / PLP following Nike's 220px filter rail + 3-up zero-radius flat card grid.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import Layout from '../components/Layout';
import { SlidersHorizontal, Search } from 'lucide-react';

const CATEGORIES = [
    'All',
    'Electronics',
    'Bags',
    'Accessories',
    'Keys',
    'Documents',
    'Books',
    'Clothing',
    'Other',
];

const ItemInventory = () => {
    const [searchParams] = useSearchParams();
    const initialQ = searchParams.get('q') || '';

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showFilters, setShowFilters] = useState(true);
    const [typeFilter, setTypeFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [query, setQuery] = useState(initialQ);
    const [sortBy, setSortBy] = useState('newest');

    useEffect(() => {
        setQuery(searchParams.get('q') || '');
    }, [searchParams]);

    useEffect(() => {
        api.get('/v1/items?limit=100')
            .then((res) => {
                const list = Array.isArray(res.data?.items)
                    ? res.data.items
                    : Array.isArray(res.data)
                      ? res.data
                      : [];
                setItems(list);
            })
            .catch((err) => console.error('Failed to fetch items:', err))
            .finally(() => setLoading(false));
    }, []);

    const filteredItems = useMemo(() => {
        let list = [...items];
        if (typeFilter !== 'all') {
            list = list.filter((i) => i.submissionType === typeFilter);
        }
        if (categoryFilter !== 'All') {
            list = list.filter(
                (i) => (i.itemAttributes?.category || '').toLowerCase() === categoryFilter.toLowerCase()
            );
        }
        if (query.trim()) {
            const q = query.toLowerCase();
            list = list.filter(
                (i) =>
                    (i.trackingId || '').toLowerCase().includes(q) ||
                    (i.itemAttributes?.category || '').toLowerCase().includes(q) ||
                    (i.itemAttributes?.description || '').toLowerCase().includes(q) ||
                    (i.itemAttributes?.color || '').toLowerCase().includes(q) ||
                    (i.location?.zoneId?.zoneName || '').toLowerCase().includes(q)
            );
        }
        if (sortBy === 'oldest') {
            list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        } else {
            list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }
        return list;
    }, [items, typeFilter, categoryFilter, query, sortBy]);

    return (
        <Layout>
            <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-8">
                {/* PLP Sub-Nav Strip */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#e5e5e5]">
                    <div>
                        <p className="text-xs text-[#707072] mb-1">Campus Catalog / All Reports</p>
                        <h1 className="text-2xl md:text-3xl font-medium text-[#111111]">
                            Lost &amp; Found ({filteredItems.length})
                        </h1>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative">
                            <Search size={16} className="absolute left-3.5 top-3 text-[#111111]" />
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Filter by keyword or ID..."
                                className="fh-search-pill pl-9 pr-4 w-56"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowFilters((v) => !v)}
                            className="inline-flex items-center gap-2 text-sm font-medium text-[#111111] px-3 py-2"
                        >
                            {showFilters ? 'Hide Filters' : 'Show Filters'}
                            <SlidersHorizontal size={16} />
                        </button>
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="text-sm font-medium text-[#111111] bg-white border border-[#cacacb] rounded-full px-4 py-2 outline-none"
                        >
                            <option value="newest">Sort By: Newest</option>
                            <option value="oldest">Sort By: Oldest</option>
                        </select>
                    </div>
                </div>

                <div className="flex flex-col lg:flex-row gap-8 pt-8">
                    {/* Left 220px Filter Sidebar */}
                    {showFilters && (
                        <aside className="w-full lg:w-[220px] flex-shrink-0 space-y-6">
                            <div className="pb-5 border-b border-[#e5e5e5]">
                                <h3 className="text-sm font-medium text-[#111111] mb-3">Report Type</h3>
                                <div className="flex flex-wrap lg:flex-col gap-2">
                                    {[
                                        { id: 'all', label: 'All Reports' },
                                        { id: 'found', label: 'Found Items' },
                                        { id: 'lost', label: 'Lost Items' },
                                    ].map((t) => (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => setTypeFilter(t.id)}
                                            className={`text-left text-sm py-1 ${
                                                typeFilter === t.id
                                                    ? 'font-medium text-[#111111] underline'
                                                    : 'text-[#4b4b4d] hover:text-[#111111]'
                                            }`}
                                        >
                                            {t.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="pb-5 border-b border-[#e5e5e5]">
                                <h3 className="text-sm font-medium text-[#111111] mb-3">Category</h3>
                                <div className="flex flex-wrap gap-2">
                                    {CATEGORIES.map((cat) => (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() => setCategoryFilter(cat)}
                                            className={
                                                categoryFilter === cat
                                                    ? 'fh-chip-active text-xs px-3 py-1.5'
                                                    : 'fh-chip text-xs px-3 py-1.5'
                                            }
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </aside>
                    )}

                    {/* 3-Up Flat Product Grid */}
                    <div className="flex-1">
                        {loading ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {[1, 2, 3, 4, 5, 6].map((n) => (
                                    <div key={n} className="bg-[#f5f5f5] aspect-square animate-pulse" />
                                ))}
                            </div>
                        ) : filteredItems.length === 0 ? (
                            <div className="bg-[#f5f5f5] p-16 text-center">
                                <p className="text-base font-medium text-[#111111] mb-2">No matching items found</p>
                                <p className="text-sm text-[#707072] mb-6">
                                    Try clearing your filters or reporting a new lost/found item.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTypeFilter('all');
                                        setCategoryFilter('All');
                                        setQuery('');
                                    }}
                                    className="fh-btn-primary"
                                >
                                    Reset Filters
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10">
                                {filteredItems.map((item) => (
                                    <Link key={item._id} to={`/item/${item._id}`} className="group block">
                                        <div className="bg-[#f5f5f5] aspect-square w-full overflow-hidden relative">
                                            {item.images?.[0] ? (
                                                <img
                                                    src={item.images[0]}
                                                    alt={item.itemAttributes?.category}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-[#9e9ea0] text-sm">
                                                    NO PHOTO
                                                </div>
                                            )}
                                            <span className="absolute top-3 left-3 bg-white text-[#111111] border border-[#e5e5e5] text-xs font-medium px-3 py-1 rounded-full">
                                                {item.submissionType === 'lost' ? 'Lost' : 'Found'}
                                            </span>
                                        </div>

                                        <div className="pt-3 space-y-1">
                                            <div className="flex items-center gap-1.5 pb-0.5">
                                                <span className="w-3 h-3 rounded-full bg-[#111111]" />
                                                <span className="w-3 h-3 rounded-full bg-[#0a7281]" />
                                                <span className="w-3 h-3 rounded-full bg-[#cacacb]" />
                                            </div>
                                            <h3 className="text-base font-medium text-[#111111]">
                                                {item.itemAttributes?.category} — {item.trackingId}
                                            </h3>
                                            <p className="text-sm text-[#707072] line-clamp-1">
                                                {item.location?.zoneId?.zoneName || 'Campus Zone'} • {item.itemAttributes?.color || 'Multi-tone'}
                                            </p>
                                            <p className="text-sm text-[#4b4b4d] line-clamp-2">
                                                {item.itemAttributes?.description}
                                            </p>
                                            <p
                                                className={`text-sm font-medium pt-1 ${
                                                    item.submissionType === 'lost' ? 'text-[#d30005]' : 'text-[#007d48]'
                                                }`}
                                            >
                                                {item.submissionType === 'lost' ? 'Active Search' : 'Verify & Claim'}
                                            </p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default ItemInventory;
