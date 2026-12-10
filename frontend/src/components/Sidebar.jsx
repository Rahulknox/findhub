/**
 * @module components/Sidebar
 * @description FindHub Nike-inspired Top Utility Bar + Primary Navigation + Mobile Drawer.
 */

import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    Search,
    Bell,
    User,
    LogOut,
    Menu,
    X,
    Shield,
    Plus,
    Cpu,
} from 'lucide-react';
import LogoutConfirmModal from './LogoutConfirmModal';

const Sidebar = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [showLogoutModal, setShowLogoutModal] = useState(false);

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/login');
        } catch {
            navigate('/login');
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        navigate(searchQuery.trim() ? `/inventory?q=${encodeURIComponent(searchQuery.trim())}` : '/inventory');
        setMobileOpen(false);
    };

    const navItems = [
        { label: 'Overview', path: '/dashboard' },
        { label: 'Browse Items', path: '/inventory' },
        { label: 'Report Item', path: '/report' },
        { label: 'Agent Mesh', path: '/agent-hub' },
        { label: 'My Claims', path: '/my-claims' },
    ];

    const isActive = (path) => location.pathname === path;

    return (
        <>
            {/* Top Utility Bar (#f5f5f5, 36px) */}
            <div className="bg-[#f5f5f5] text-[#111111] h-9 px-6 md:px-12 flex items-center justify-between text-xs font-medium">
                <div className="flex items-center gap-4">
                    <span className="font-semibold tracking-wide">FINDHUB CAMPUS</span>
                    <span className="hidden sm:inline text-[#707072]">5-Agent AI Recovery Mesh</span>
                </div>
                <div className="flex items-center gap-3 text-[#111111]">
                    <Link to="/agent-hub" className="hover:text-[#707072] transition-colors flex items-center gap-1">
                        <Cpu size={12} />
                        Agent Status
                    </Link>
                    <span className="text-[#cacacb]">|</span>
                    {(user?.role === 'admin' || user?.role === 'delegated_admin') && (
                        <>
                            <Link to="/admin" className="hover:text-[#707072] transition-colors flex items-center gap-1">
                                <Shield size={12} />
                                Admin
                            </Link>
                            <span className="text-[#cacacb]">|</span>
                        </>
                    )}
                    {user ? (
                        <>
                            <Link to="/profile" className="hover:text-[#707072] transition-colors">
                                {user.fullName || 'Account'}
                            </Link>
                            <span className="text-[#cacacb]">|</span>
                            <button
                                type="button"
                                onClick={() => setShowLogoutModal(true)}
                                className="hover:text-[#707072] transition-colors"
                            >
                                Sign Out
                            </button>
                        </>
                    ) : (
                        <Link to="/login" className="hover:text-[#707072] transition-colors">
                            Sign In
                        </Link>
                    )}
                </div>
            </div>

            {/* Primary Nav (#ffffff, 60px, inset hairline) */}
            <header className="sticky top-0 z-40 bg-white fh-hairline-bottom">
                <div className="max-w-[1440px] mx-auto px-6 md:px-12 h-16 flex items-center justify-between gap-4">
                    {/* Left: Wordmark */}
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            className="lg:hidden w-10 h-10 rounded-full bg-[#f5f5f5] flex items-center justify-center text-[#111111]"
                            aria-label="Open menu"
                        >
                            <Menu size={20} />
                        </button>
                        <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2">
                            <span className="text-2xl font-display-campaign tracking-tight text-[#111111]">
                                FINDHUB
                            </span>
                        </Link>
                    </div>

                    {/* Center: Primary Navigation Links */}
                    <nav className="hidden lg:flex items-center gap-7">
                        {navItems.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`text-[15px] font-medium py-5 transition-colors border-b-2 ${
                                    isActive(item.path)
                                        ? 'text-[#111111] border-[#111111]'
                                        : 'text-[#111111] border-transparent hover:text-[#707072]'
                                }`}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    {/* Right: Search Pill + Circular Icon Controls */}
                    <div className="flex items-center gap-2.5">
                        <form onSubmit={handleSearch} className="hidden sm:flex items-center relative" role="search">
                            <Search size={16} className="absolute left-3.5 text-[#111111] pointer-events-none" aria-hidden="true" />
                            <input
                                id="header-search"
                                name="q"
                                type="search"
                                aria-label="Search lost and found items"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search items"
                                className="fh-search-pill pl-9 pr-4 w-44 md:w-56"
                            />
                        </form>
                        <Link
                            to="/report"
                            className="w-10 h-10 rounded-full bg-[#f5f5f5] hover:bg-[#e5e5e5] flex items-center justify-center text-[#111111] transition-colors"
                            title="Report Item"
                        >
                            <Plus size={18} />
                        </Link>
                        <Link
                            to="/notifications"
                            className="w-10 h-10 rounded-full bg-[#f5f5f5] hover:bg-[#e5e5e5] flex items-center justify-center text-[#111111] transition-colors"
                            title="Notifications"
                        >
                            <Bell size={18} />
                        </Link>
                        <Link
                            to="/profile"
                            className="w-10 h-10 rounded-full bg-[#f5f5f5] hover:bg-[#e5e5e5] flex items-center justify-center text-[#111111] transition-colors"
                            title="Profile"
                        >
                            <User size={18} />
                        </Link>
                    </div>
                </div>
            </header>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
                    <div className="relative w-80 max-w-full bg-white h-full p-6 flex flex-col justify-between z-10">
                        <div>
                            <div className="flex items-center justify-between pb-6 border-b border-[#e5e5e5]">
                                <span className="text-2xl font-display-campaign text-[#111111]">FINDHUB</span>
                                <button
                                    type="button"
                                    onClick={() => setMobileOpen(false)}
                                    className="w-10 h-10 rounded-full bg-[#f5f5f5] flex items-center justify-center"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                            <form onSubmit={handleSearch} className="mt-6 mb-4 relative">
                                <Search size={16} className="absolute left-3.5 top-3 text-[#111111]" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search lost & found items"
                                    className="fh-search-pill pl-9 pr-4 w-full"
                                />
                            </form>
                            <nav className="flex flex-col divide-y divide-[#e5e5e5]">
                                {navItems.map((item) => (
                                    <Link
                                        key={item.path}
                                        to={item.path}
                                        onClick={() => setMobileOpen(false)}
                                        className={`py-4 text-lg font-medium ${
                                            isActive(item.path) ? 'text-[#111111]' : 'text-[#4b4b4d]'
                                        }`}
                                    >
                                        {item.label}
                                    </Link>
                                ))}
                            </nav>
                        </div>
                        {user && (
                            <button
                                type="button"
                                onClick={() => {
                                    setMobileOpen(false);
                                    setShowLogoutModal(true);
                                }}
                                className="fh-btn-secondary w-full"
                            >
                                <LogOut size={16} />
                                Sign Out
                            </button>
                        )}
                    </div>
                </div>
            )}

            <LogoutConfirmModal
                isOpen={showLogoutModal}
                onClose={() => setShowLogoutModal(false)}
                onConfirm={handleLogout}
            />
        </>
    );
};

export default Sidebar;
