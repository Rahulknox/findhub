/**
 * @module App
 * @description Root application component — configures React Router, AuthProvider,
 * and declares all public, protected, and admin routes.
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import VisitorRegister from './pages/VisitorRegister';
import Dashboard from './pages/Dashboard';
import ReportItem from './pages/ReportItem';
import ItemInventory from './pages/ItemInventory';
import ItemDetails from './pages/ItemDetails';
import SubmitClaim from './pages/SubmitClaim';
import MyClaims from './pages/MyClaims';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import AgentHub from './pages/AgentHub';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import RoleManagement from './pages/admin/RoleManagement';
import ZoneManagement from './pages/admin/ZoneManagement';
import ClaimsManagement from './pages/admin/Claims';
import AIConfig from './pages/admin/AIConfig';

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
                    <AppRoutes />
                </AuthProvider>
            </Router>
        </ErrorBoundary>
    );
}

export default App;