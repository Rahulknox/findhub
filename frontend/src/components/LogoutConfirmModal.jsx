/**
 * @module components/LogoutConfirmModal
 * @description Confirmation dialog shown before logging the user out.
 */

import React from 'react';
import { LogOut, X } from 'lucide-react';

const LogoutConfirmModal = ({ isOpen, onClose, onConfirm }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={onClose} />
            <div className="relative bg-white border border-[#e5e5e5] p-8 w-full max-w-md mx-4">
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#f5f5f5] flex items-center justify-center text-[#111111]"
                >
                    <X size={18} />
                </button>
                <div className="flex justify-center mb-4">
                    <div className="w-12 h-12 rounded-full bg-[#f5f5f5] flex items-center justify-center">
                        <LogOut size={22} className="text-[#111111]" />
                    </div>
                </div>
                <div className="text-center mb-6">
                    <h3 className="text-xl font-medium text-[#111111] mb-1">Confirm Sign Out</h3>
                    <p className="text-sm text-[#707072]">Are you sure you want to sign out of FindHub?</p>
                </div>
                <div className="flex gap-3">
                    <button type="button" onClick={onClose} className="fh-btn-secondary flex-1">
                        Cancel
                    </button>
                    <button type="button" onClick={onConfirm} className="fh-btn-primary flex-1">
                        Sign Out
                    </button>
                </div>
            </div>
        </div>
    );
};

export default LogoutConfirmModal;
