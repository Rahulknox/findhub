/**
 * @module components/Layout
 * @description Shared FindHub editorial layout wrapper — pure white canvas with top utility & primary navigation.
 */

import React from 'react';
import Sidebar from './Sidebar';

const Layout = ({ children }) => {
    return (
        <div className="min-h-screen bg-white text-[#111111] flex flex-col">
            <Sidebar />
            <main className="flex-1">
                {children}
            </main>
        </div>
    );
};

export default Layout;
