import React, { useEffect, useState } from 'react';
import { MusicGenre } from '../types';
import { audioService } from '../services/audioService';

interface MusicPlayerProps {
    isOpen: boolean;
    onClose: () => void;
}

const GENRES: MusicGenre[] = [
    'White Noise', 'Classical', 'Lofi Hip Hop', 'Rap', 'Indie',
    'Rock', 'Alternative Rock', 'Pop'
];

export const MusicPlayer: React.FC<MusicPlayerProps> = ({ isOpen, onClose }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentGenre, setCurrentGenre] = useState<MusicGenre | null>(null);
    const [trackName, setTrackName] = useState("Ready to play");

    const handlePlay = (genre: MusicGenre) => {
        setCurrentGenre(genre);
        setIsPlaying(true);
        audioService.playGenre(genre, (name) => setTrackName(name));
    };

    const handleStop = () => {
        setIsPlaying(false);
        setCurrentGenre(null);
        setTrackName("Stopped");
        audioService.stop();
    };

    const handleNext = () => {
        if (currentGenre) {
            handlePlay(currentGenre);
        }
    };

    // Clean up audio when component unmounts or modal closes
    useEffect(() => {
       if (!isOpen) {
           // Optional: Stop music when closing modal? 
           // The user might want background music. keeping it running.
       }
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-zinc-900 border border-zinc-700 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="p-6 bg-gradient-to-br from-indigo-900 to-zinc-900 border-b border-white/10 text-center relative">
                    <button 
                        onClick={onClose}
                        className="absolute right-4 top-4 text-zinc-400 hover:text-white transition-colors"
                    >
                        <i className="fas fa-times text-xl"></i>
                    </button>
                    <div className="w-16 h-16 bg-indigo-500 rounded-full mx-auto mb-4 flex items-center justify-center shadow-lg shadow-indigo-500/50 animate-pulse">
                        <i className="fas fa-music text-2xl text-white"></i>
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-1">Gen-AI Synth Station</h2>
                    <p className="text-indigo-200 text-sm font-medium">{trackName}</p>
                    
                    {isPlaying && (
                        <div className="mt-6 flex justify-center gap-4">
                            <button onClick={handleStop} className="bg-red-500/20 hover:bg-red-500/40 text-red-200 px-6 py-2 rounded-full text-sm font-bold transition-all border border-red-500/30">
                                <i className="fas fa-stop mr-2"></i> Stop
                            </button>
                            <button onClick={handleNext} className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-full text-sm font-bold transition-all border border-white/10">
                                <i className="fas fa-forward mr-2"></i> Next Track
                            </button>
                        </div>
                    )}
                </div>

                <div className="p-6 overflow-y-auto">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {GENRES.map(genre => (
                            <button
                                key={genre}
                                onClick={() => handlePlay(genre)}
                                className={`p-3 rounded-xl text-sm font-semibold transition-all duration-200 border ${
                                    currentGenre === genre && isPlaying
                                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-[0_0_15px_rgba(79,70,229,0.5)] transform scale-105'
                                        : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700 hover:border-zinc-500'
                                }`}
                            >
                                {genre}
                            </button>
                        ))}
                    </div>
                </div>

                {isPlaying && (
                    <div className="h-1 w-full bg-zinc-800 overflow-hidden">
                        <div className="h-full bg-indigo-500 animate-[pulse_0.5s_ease-in-out_infinite] w-full origin-left transform scale-x-75"></div>
                    </div>
                )}
            </div>
        </div>
    );
};