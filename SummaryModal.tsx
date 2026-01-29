import React from 'react';
import { ChatSession } from '../types';

interface SummaryModalProps {
    isOpen: boolean;
    onClose: () => void;
    totalFocusSeconds: number;
    todaysSessions: ChatSession[];
}

export const SummaryModal: React.FC<SummaryModalProps> = ({ isOpen, onClose, totalFocusSeconds, todaysSessions }) => {
    if (!isOpen) return null;

    const formatDuration = (totalSeconds: number) => {
        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        
        if (h > 0) return `${h}h ${m}m`;
        return `${m}m`;
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-zinc-900 border border-zinc-700 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-[fadeIn_0.2s_ease-out]">
                
                {/* Header */}
                <div className="p-6 bg-gradient-to-br from-emerald-900 to-zinc-900 border-b border-white/10 relative">
                    <button 
                        onClick={onClose}
                        className="absolute right-4 top-4 text-zinc-400 hover:text-white transition-colors"
                    >
                        <i className="fas fa-times text-xl"></i>
                    </button>
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-500/20 rounded-full flex items-center justify-center border border-emerald-500/30">
                            <i className="fas fa-chart-pie text-xl text-emerald-400"></i>
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white">Daily Summary</h2>
                            <p className="text-emerald-200/70 text-xs font-medium uppercase tracking-wider">
                                {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6 overflow-y-auto">
                    
                    {/* Focus Time Card */}
                    <div className="bg-zinc-800/50 rounded-xl p-5 border border-zinc-700/50 flex flex-col items-center justify-center text-center">
                        <span className="text-zinc-400 text-xs font-bold uppercase tracking-wider mb-2">Total Focus Time</span>
                        <div className="text-4xl font-mono font-bold text-white mb-1">
                            {formatDuration(totalFocusSeconds)}
                        </div>
                        <div className="text-xs text-zinc-500">
                             Keep up the momentum!
                        </div>
                    </div>

                    {/* Work Log */}
                    <div>
                        <h3 className="text-sm font-bold text-zinc-300 mb-3 flex items-center gap-2">
                            <i className="fas fa-clipboard-list text-indigo-400"></i>
                            Topics Explored Today
                        </h3>
                        {todaysSessions.length > 0 ? (
                            <div className="space-y-2">
                                {todaysSessions.map(session => (
                                    <div key={session.id} className="bg-zinc-800 rounded-lg p-3 border border-zinc-700/50 flex items-start gap-3">
                                        <div className="mt-1 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></div>
                                        <div>
                                            <div className="text-sm font-medium text-zinc-200 line-clamp-1">{session.title}</div>
                                            <div className="text-[10px] text-zinc-500 mt-0.5">
                                                {session.messages.length} interactions • Last active {new Date(session.updatedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-6 border border-dashed border-zinc-800 rounded-xl text-zinc-600 text-sm">
                                No active research sessions yet today.
                            </div>
                        )}
                    </div>

                </div>

                {/* Footer */}
                <div className="p-4 border-t border-zinc-800 bg-zinc-900/50 flex justify-center">
                    <button onClick={onClose} className="text-zinc-400 hover:text-white text-sm font-medium transition-colors">
                        Close Summary
                    </button>
                </div>
            </div>
        </div>
    );
};