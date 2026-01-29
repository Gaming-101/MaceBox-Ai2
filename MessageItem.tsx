import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Message } from '../types';

interface MessageItemProps {
    message: Message;
}

export const MessageItem: React.FC<MessageItemProps> = ({ message }) => {
    const isUser = message.sender === 'user';
    const [isSpeaking, setIsSpeaking] = useState(false);

    useEffect(() => {
        // Stop speaking this specific message if the component unmounts
        return () => {
            if (isSpeaking) {
                window.speechSynthesis.cancel();
            }
        };
    }, [isSpeaking]);

    const handleSpeak = () => {
        if (isSpeaking) {
            window.speechSynthesis.cancel();
            setIsSpeaking(false);
            return;
        }

        // Cancel any other speaking instances
        window.speechSynthesis.cancel();

        // Create utterance
        // Basic cleanup to remove excessive markdown symbols from being read aloud
        const cleanText = message.text
            .replace(/[*#`_]/g, '') // Remove standard markdown chars
            .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1'); // Replace links with just text
        
        const utterance = new SpeechSynthesisUtterance(cleanText);
        
        // Attempt to find a better English voice
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => v.name.includes('Google') && v.lang.includes('en')) || 
                               voices.find(v => v.lang.includes('en'));
        if (preferredVoice) utterance.voice = preferredVoice;

        utterance.rate = 1.0;
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        setIsSpeaking(true);
        window.speechSynthesis.speak(utterance);
    };
    
    return (
        <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} group`}>
            <div 
                className={`max-w-[90%] md:max-w-[80%] rounded-2xl px-5 py-4 shadow-sm text-[0.95rem] leading-relaxed transition-all relative ${
                    isUser 
                        ? 'bg-indigo-600 text-white rounded-br-none shadow-indigo-900/20' 
                        : 'bg-zinc-800 text-zinc-100 rounded-bl-none border border-zinc-700 shadow-zinc-900/30'
                }`}
            >
                {isUser ? (
                    <div className="whitespace-pre-wrap font-medium">{message.text}</div>
                ) : (
                    // Markdown Renderer for Bot
                    <div className="prose prose-invert prose-sm max-w-none prose-headings:text-zinc-100 prose-a:text-blue-400 prose-code:text-amber-200 prose-pre:bg-zinc-900 prose-pre:border prose-pre:border-zinc-700">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {message.text}
                        </ReactMarkdown>
                    </div>
                )}
                
                {/* Timestamp & Metadata & Actions */}
                <div className={`text-[10px] mt-2 flex items-center gap-2 ${isUser ? 'text-indigo-200 justify-end' : 'text-zinc-500 justify-start'}`}>
                    <span>{new Date(message.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    
                    {!isUser && (
                        <>
                            <span className="bg-zinc-700/50 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider font-bold">AI Scholar</span>
                            <button 
                                onClick={handleSpeak}
                                className={`ml-2 p-1 rounded hover:bg-zinc-700 transition-colors ${isSpeaking ? 'text-indigo-400 animate-pulse' : 'text-zinc-500 hover:text-indigo-300'}`}
                                title="Read Aloud"
                            >
                                <i className={`fas ${isSpeaking ? 'fa-volume-high' : 'fa-volume-low'}`}></i>
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};