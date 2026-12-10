/**
 * @module App
 * @description Root application component — configures React Router, AuthProvider,
 * and declares all public, protected, and admin routes.
 */

import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Lazy-loaded route chunks for optimal bundle efficiency
const LandingPage = lazy(() => import('./pages/LandingPage'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const VisitorRegister = lazy(() => import('./pages/VisitorRegister'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ReportItem = lazy(() => import('./pages/ReportItem'));
const ItemInventory = lazy(() => import('./pages/ItemInventory'));
const ItemDetails = lazy(() => import('./pages/ItemDetails'));
const SubmitClaim = lazy(() => import('./pages/SubmitClaim'));
const MyClaims = lazy(() => import('./pages/MyClaims'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Profile = lazy(() => import('./pages/Profile'));
const AgentHub = lazy(() => import('./pages/AgentHub'));

// Lazy-loaded Admin Pages
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const RoleManagement = lazy(() => import('./pages/admin/RoleManagement'));
const ZoneManagement = lazy(() => import('./pages/admin/ZoneManagement'));
const ClaimsManagement = lazy(() => import('./pages/admin/Claims'));
const AIConfig = lazy(() => import('./pages/admin/AIConfig'));

/**
 * Route guard that redirects unauthenticated users to `/login`
 * and unauthorised roles to `/dashboard`.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children - Child route element
 * @param {string[]} [props.allowedRoles=[]] - Roles permitted to access this route
 */
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
};

/**
 * Route guard for public pages — redirects authenticated users to their
 * dashboard (admin or regular) to prevent re-visiting login/register.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children - Child route element
 */
const PublicRoute = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
            </div>
        );
    }

    if (user) {
        if (user.role === 'admin' || user.role === 'delegated_admin') {
            return <Navigate to="/admin" replace />;
        }
        return <Navigate to="/dashboard" replace />;
    }

    return children;
};

function AppRoutes() {
    return (
        <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/home" element={<LandingPage />} />
            <Route
                path="/login"
                element={
                    <PublicRoute>
                        <Login />
                    </PublicRoute>
                }
            />
            <Route
                path="/register"
                element={
                    <PublicRoute>
                        <Register />
                    </PublicRoute>
                }
            />
            <Route
                path="/register-visitor"
                element={
                    <PublicRoute>
                        <VisitorRegister />
                    </PublicRoute>
                }
            />

            {/* Protected User Routes */}
            <Route
                path="/dashboard"
                element={
                    <ProtectedRoute>
                        <Dashboard />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/agent-hub"
                element={
                    <ProtectedRoute>
                        <AgentHub />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/report"
                element={
                    <ProtectedRoute>
                        <ReportItem />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/inventory"
                element={
                    <ProtectedRoute>
                        <ItemInventory />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/item/:id"
                element={
                    <ProtectedRoute>
                        <ItemDetails />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/claim/:itemId"
                element={
                    <ProtectedRoute>
                        <SubmitClaim />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/my-claims"
                element={
                    <ProtectedRoute>
                        <MyClaims />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/notifications"
                element={
                    <ProtectedRoute>
                        <Notifications />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/profile"
                element={
                    <ProtectedRoute>
                        <Profile />
                    </ProtectedRoute>
                }
            />

            {/* Admin Routes */}
            <Route
                path="/admin"
                element={
                    <ProtectedRoute allowedRoles={['admin', 'delegated_admin']}>
                        <AdminDashboard />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/roles"
                element={
                    <ProtectedRoute allowedRoles={['admin', 'delegated_admin']}>
                        <RoleManagement />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/zones"
                element={
                    <ProtectedRoute allowedRoles={['admin', 'delegated_admin']}>
                        <ZoneManagement />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/claims"
                element={
                    <ProtectedRoute allowedRoles={['admin', 'delegated_admin']}>
                        <ClaimsManagement />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/ai-config"
                element={
                    <ProtectedRoute allowedRoles={['admin', 'delegated_admin']}>
                        <AIConfig />
                    </ProtectedRoute>
                }
            />

            {/* Catch all - redirect to home */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }
    static getDerivedStateFromError() {
        return { hasError: true };
    }
    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-white text-[#111111] flex flex-col items-center justify-center p-6 text-center">
                    <h1 className="text-2xl font-medium mb-2">Something went wrong</h1>
                    <p className="text-sm text-[#707072] mb-6">Please reload the page or return to the home view.</p>
                    <button
                        type="button"
                        onClick={() => {
                            this.setState({ hasError: false });
                            window.location.href = '/';
                        }}
                        className="fh-btn-primary"
                    >
                        Return Home
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}

function App() {
    return (
        <ErrorBoundary>
            <Router>
                <AuthProvider>
                    <Suspense
                        fallback={
                            <div className="min-h-screen bg-white text-[#111111] flex items-center justify-center text-sm font-medium">
                                Loading FindHub...
                            </div>
                        }
                    >
                        <AppRoutes />
                    </Suspense>
                </AuthProvider>
            </Router>
        </ErrorBoundary>
    );
}

export default App;