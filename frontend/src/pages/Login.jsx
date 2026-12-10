/**
 * @module pages/Login
 * @description FindHub Sign In page in pure monochrome editorial design with 1-click Demo Access.
 */

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, Loader2, ArrowRight } from 'lucide-react';
import Sidebar from '../components/Sidebar';

const Login = () => {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const user = await login({
                email: formData.email,
                password: formData.password,
            });
            navigate(user.role === 'admin' || user.role === 'delegated_admin' ? '/admin' : '/dashboard');
        } catch (err) {
            setError(err.error || err.message || 'Invalid email or password');
        } finally {
            setLoading(false);
        }
    };

    const handleDemoLogin = async (email) => {
        setFormData({ email, password: 'FindHub@123' });
        setError('');
        setLoading(true);
        try {
            const user = await login({ email, password: 'FindHub@123' });
            navigate(user.role === 'admin' || user.role === 'delegated_admin' ? '/admin' : '/dashboard');
        } catch (err) {
            setError(err.error || err.message || 'Demo login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-white text-[#111111] flex flex-col">
            <Sidebar />

            <main className="flex-1 flex items-center justify-center px-6 py-12">
                <div className="w-full max-w-md space-y-8">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#707072] mb-2">
                            FindHub Campus Access
                        </p>
                        <h1 className="text-3xl font-medium tracking-tight text-[#111111]">
                            Enter your credentials to continue.
                        </h1>
                    </div>

                    {error && (
                        <div className="p-4 bg-[#f5f5f5] border-l-4 border-[#d30005] text-[#d30005] text-sm font-medium">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label htmlFor="login-email" className="block text-sm font-medium text-[#111111] mb-2">Email</label>
                            <input
                                id="login-email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                className="w-full h-12 px-4 bg-[#f5f5f5] text-[#111111] placeholder-[#707072] rounded-[24px] outline-none focus:bg-white focus:ring-2 focus:ring-[#111111] transition-all"
                                placeholder="you@findhub.edu"
                                required
                                disabled={loading}
                            />
                        </div>

                        <div>
                            <label htmlFor="login-password" className="block text-sm font-medium text-[#111111] mb-2">Password</label>
                            <div className="relative">
                                <input
                                    id="login-password"
                                    name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="w-full h-12 pl-4 pr-12 bg-[#f5f5f5] text-[#111111] placeholder-[#707072] rounded-[24px] outline-none focus:bg-white focus:ring-2 focus:ring-[#111111] transition-all"
                                    placeholder="••••••••"
                                    required
                                    disabled={loading}
                                />
                                <button
                                    type="button"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#707072] hover:text-[#111111]"
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <button type="submit" disabled={loading} className="fh-btn-primary w-full">
                            {loading ? (
                                <>
                                    <Loader2 size={18} className="animate-spin" />
                                    Signing In...
                                </>
                            ) : (
                                <>
                                    Sign In
                                    <ArrowRight size={18} />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Instant Demo Access */}
                    <div className="pt-6 border-t border-[#e5e5e5]">
                        <p className="text-xs font-medium uppercase tracking-wider text-[#707072] mb-3">
                            Instant Demo Access
                        </p>
                        <div className="grid grid-cols-3 gap-2.5">
                            {[
                                { label: 'Student', email: 'student@findhub.edu' },
                                { label: 'Finder', email: 'finder@findhub.edu' },
                                { label: 'Admin', email: 'admin@findhub.edu' },
                            ].map((demo) => (
                                <button
                                    key={demo.label}
                                    type="button"
                                    disabled={loading}
                                    onClick={() => handleDemoLogin(demo.email)}
                                    className="fh-chip hover:bg-[#111111] hover:text-white hover:border-[#111111] py-2.5"
                                >
                                    {demo.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="pt-4 flex items-center justify-between text-sm text-[#707072]">
                        <Link to="/register" className="underline text-[#111111] font-medium">
                            Create Account
                        </Link>
                        <Link to="/register-visitor" className="underline hover:text-[#111111]">
                            Visitor Access
                        </Link>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Login;
