import React from 'react';
import { ChatSession } from '../types';

interface HistoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    chats: ChatSession[];
    activeChatId: string | null;
    onSelectChat: (id: string) => void;
    onDeleteChat: (id: string, e: React.MouseEvent) => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({ isOpen, onClose, chats, activeChatId, onSelectChat, onDeleteChat }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-zinc-900 border border-zinc-700 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh] animate-[fadeIn_0.2s_ease-out]">
                {/* Header */}
                <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-900">
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                        <i className="fas fa-layer-group text-indigo-500"></i>
                        Your Research
                    </h2>
                    <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors">
                        <i className="fas fa-times text-lg"></i>
                    </button>
                </div>

                {/* List */}
                <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar bg-zinc-950/50">
                    {chats.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
                            <i className="fas fa-folder-open text-4xl mb-3 opacity-20"></i>
                            <p className="text-sm">No research sessions yet.</p>
                        </div>
                    ) : (
                        chats.map(chat => (
                            <div 
                                key={chat.id}
                                onClick={() => { onSelectChat(chat.id); onClose(); }}
                                className={`group flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all border ${
                                    activeChatId === chat.id 
                                    ? 'bg-indigo-900/20 border-indigo-500/30 text-indigo-200 shadow-sm' 
                                    : 'bg-zinc-800/40 border-zinc-800 hover:bg-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200'
                                }`}
                            >
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${activeChatId === chat.id ? 'bg-indigo-500/20 text-indigo-400' : 'bg-zinc-900 text-zinc-600 group-hover:bg-zinc-700 group-hover:text-zinc-400'}`}>
                                    <i className="fas fa-book text-sm"></i>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className={`text-sm font-bold truncate ${activeChatId === chat.id ? 'text-white' : 'text-zinc-300'}`}>{chat.title}</h3>
                                    <p className="text-[10px] opacity-60 truncate mt-0.5 font-medium uppercase tracking-wide">
                                        Last active: {new Date(chat.updatedAt).toLocaleDateString()}
                                    </p>
                                </div>
                                <button 
                                    onClick={(e) => {
                                        onDeleteChat(chat.id, e);
                                        // Should we close if active chat deleted? handled in App.tsx logic usually
                                    }}
                                    className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-600 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                                    title="Delete Session"
                                >
                                    <i className="fas fa-trash text-xs"></i>
                                </button>
                            </div>
                        ))
                    )}
                </div>
                
                <div className="p-3 border-t border-zinc-800 bg-zinc-900 text-center">
                    <p className="text-[10px] text-zinc-600">Select a session to resume research</p>
                </div>
            </div>
        </div>
    );
};