import React, { useState, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { ChatSession, Message } from './types';
import { generateResponse } from './services/geminiService';
import { MusicPlayer } from './components/MusicPlayer';
import { MessageItem } from './components/MessageItem';
import { SummaryModal } from './components/SummaryModal';
import { HistoryModal } from './components/HistoryModal';

function App() {
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showMusicModal, setShowMusicModal] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  
  // Voice Input State
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Focus Timer State
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  
  // Stats State
  const [totalFocusTime, setTotalFocusTime] = useState(0);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Load chats & Stats
  useEffect(() => {
    // Chats
    const savedChats = localStorage.getItem('macebox_chats');
    if (savedChats) {
      try {
        const parsed = JSON.parse(savedChats);
        if (parsed.length > 0) {
          setChats(parsed);
          setActiveChatId(parsed[0].id);
        } else {
            createNewChat();
        }
      } catch (e) {
        console.error("Failed to load chats", e);
        createNewChat();
      }
    } else {
        createNewChat();
    }

    // Stats Logic
    const savedFocusTime = localStorage.getItem('macebox_focus_total');
    const savedDate = localStorage.getItem('macebox_focus_date');
    const todayStr = new Date().toDateString();

    if (savedDate !== todayStr) {
        // New day, reset stats
        setTotalFocusTime(0);
        localStorage.setItem('macebox_focus_date', todayStr);
        localStorage.setItem('macebox_focus_total', '0');
    } else if (savedFocusTime) {
        setTotalFocusTime(parseInt(savedFocusTime, 10));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Initialize Speech Recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = 'en-US';

        recognitionRef.current.onresult = (event: any) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                transcript += event.results[i][0].transcript;
            }
            setInput(transcript);
        };

        recognitionRef.current.onend = () => {
            setIsListening(false);
        };
        
        recognitionRef.current.onerror = (event: any) => {
             console.error("Speech error", event.error);
             setIsListening(false);
        };
    }
  }, []);

  // Save chats
  useEffect(() => {
    if (chats.length > 0) {
      localStorage.setItem('macebox_chats', JSON.stringify(chats));
    }
  }, [chats]);

  // Save Stats whenever totalFocusTime changes
  useEffect(() => {
      // We check if it's > 0 to avoid overwriting on initial render before load
      localStorage.setItem('macebox_focus_total', totalFocusTime.toString());
      localStorage.setItem('macebox_focus_date', new Date().toDateString());
  }, [totalFocusTime]);

  // Timer Logic
  useEffect(() => {
    let interval: number | null = null;
    if (isTimerRunning) {
      interval = window.setInterval(() => {
          setTimerSeconds(s => {
              if (s <= 0) {
                  setIsTimerRunning(false);
                  return 0;
              }
              return s - 1;
          });
          // Increment total focus time
          setTotalFocusTime(t => t + 1);
      }, 1000);
    }
    return () => { if(interval) clearInterval(interval); };
  }, [isTimerRunning]);

  // Auto scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats, activeChatId, isProcessing, input, isListening]);

  const createNewChat = () => {
    const newChat: ChatSession = {
      id: uuidv4(),
      title: `Research Session ${chats.length + 1}`,
      messages: [
        { 
          id: uuidv4(), 
          sender: 'bot', 
          text: '# Welcome to MaceBox Scholar\n\nI am your academic research assistant. I can help you:\n\n*   Draft outlines for essays\n*   Summarize complex articles\n*   Explain difficult concepts\n\n**Tip:** Use the sidebar to set a focus timer or play study music.', 
          timestamp: Date.now() 
        }
      ],
      isCustomNamed: false,
      updatedAt: Date.now()
    };
    setChats(prev => [newChat, ...prev]);
    setActiveChatId(newChat.id);
    if (window.innerWidth < 768) setShowSidebar(false);
  };

  const deleteChat = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Delete this research session?")) {
        const newChats = chats.filter(c => c.id !== id);
        setChats(newChats);
        if (activeChatId === id) {
            setActiveChatId(newChats.length > 0 ? newChats[0].id : null);
            if (newChats.length === 0) createNewChat();
        }
    }
  };

  const activeChat = chats.find(c => c.id === activeChatId);

  // Helper to get today's sessions
  const getTodaysSessions = () => {
      const startOfDay = new Date();
      startOfDay.setHours(0,0,0,0);
      return chats.filter(c => c.updatedAt >= startOfDay.getTime());
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleExportChat = () => {
      if (!activeChat) return;
      const content = activeChat.messages.map(m => {
          return `[${new Date(m.timestamp).toLocaleString()}] ${m.sender.toUpperCase()}:\n${m.text}\n`;
      }).join('\n----------------------------------------\n');
      
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeChat.title.replace(/\s+/g, '_')}_Notes.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
        alert("Voice input is not supported in this browser. Please use Chrome, Edge, or Safari.");
        return;
    }
    if (isListening) {
        recognitionRef.current.stop();
    } else {
        setInput(''); 
        recognitionRef.current.start();
        setIsListening(true);
    }
  };

  const handleSendMessage = async (textOverride?: string) => {
    const textToSend = textOverride || input;
    if (!textToSend.trim() || !activeChatId) return;

    if (!textOverride) setInput('');
    setIsProcessing(true);

    const userMsg: Message = {
        id: uuidv4(),
        sender: 'user',
        text: textToSend.trim(),
        timestamp: Date.now()
    };

    setChats(prev => prev.map(c => {
        if (c.id === activeChatId) {
            return { ...c, messages: [...c.messages, userMsg], updatedAt: Date.now() };
        }
        return c;
    }));

    let botResponseText = "";
    
    // Commands
    if (textToSend.toLowerCase().startsWith('/calc')) {
        try {
            const eq = textToSend.replace(/\/calc/i, '').trim();
            // eslint-disable-next-line no-new-func
            const res = new Function('return ' + eq.replace(/[^0-9+\-*/().]/g, ''))();
            botResponseText = `**Calculation Result**\n\`\`\`\n${eq} = ${res}\n\`\`\``;
        } catch {
            botResponseText = "Could not calculate. Please check your syntax.";
        }
    } else if (textToSend.toLowerCase().startsWith('/info')) {
        const topic = textToSend.replace(/\/info/i, '').trim();
        botResponseText = `### Research Topic: ${topic}\n\n*Simulated Encyclopedia Entry:*\n\n**${topic}** is a subject of interest. In a full production environment, this would pull data from Wikipedia or academic databases.`;
    } else {
        botResponseText = await generateResponse(textToSend);
    }

    const botMsg: Message = {
        id: uuidv4(),
        sender: 'bot',
        text: botResponseText,
        timestamp: Date.now()
    };

    setChats(prev => prev.map(c => {
        if (c.id === activeChatId) {
            let newTitle = c.title;
            if (!c.isCustomNamed && c.messages.length <= 2) {
                newTitle = textToSend.slice(0, 25) + (textToSend.length > 25 ? "..." : "");
            }
            return { 
                ...c, 
                title: newTitle,
                messages: [...c.messages, botMsg], 
                updatedAt: Date.now() 
            };
        }
        return c;
    }));

    setIsProcessing(false);
  };

  const QuickPrompt = ({ text, icon }: { text: string, icon: string }) => (
      <button 
        onClick={() => handleSendMessage(text)}
        className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-indigo-500/50 rounded-lg text-sm text-zinc-300 transition-all text-left"
      >
          <i className={`fas ${icon} text-indigo-400`}></i>
          {text}
      </button>
  );

  return (
    <div className="flex h-screen w-screen bg-black font-sans">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-80 bg-zinc-900 border-r border-zinc-800 transform transition-transform duration-300 ease-in-out ${showSidebar ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 flex flex-col shadow-2xl`}>
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50 backdrop-blur">
            <div>
                <h1 className="text-lg font-bold text-white tracking-wide">
                    <i className="fas fa-graduation-cap text-indigo-500 mr-2"></i>MaceBox
                </h1>
                <p className="text-xs text-zinc-500 font-medium tracking-wider">SCHOLAR EDITION</p>
            </div>
            <button onClick={createNewChat} className="md:hidden text-zinc-400 hover:text-white">
                <i className="fas fa-plus"></i>
            </button>
        </div>

        {/* Focus Timer Widget */}
        <div className="px-5 py-6 border-b border-zinc-800 bg-gradient-to-b from-zinc-900 to-zinc-800/50">
            <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Focus Timer</span>
                <i className="fas fa-clock text-zinc-600"></i>
            </div>
            <div className="text-4xl font-mono font-bold text-white text-center tracking-widest my-2 transition-colors duration-300">
                {formatTime(timerSeconds)}
            </div>
            
            {/* Timer Controls */}
            <div className="flex gap-2 mt-3">
                <button 
                    onClick={() => setIsTimerRunning(!isTimerRunning)}
                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${isTimerRunning ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-900/50'}`}
                >
                    {isTimerRunning ? 'Pause' : 'Start Focus'}
                </button>
                <button 
                    onClick={() => { setIsTimerRunning(false); setTimerSeconds(25*60); }}
                    className="px-3 py-2 bg-zinc-800 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-700 transition-colors"
                    title="Reset to 25m"
                >
                    <i className="fas fa-redo"></i>
                </button>
            </div>

            {/* Timer Presets (Visible when not running) */}
            {!isTimerRunning && (
                <div className="flex justify-between mt-4 border-t border-zinc-700/50 pt-3">
                    <button onClick={() => setTimerSeconds(15 * 60)} className="text-xs font-medium text-zinc-500 hover:text-indigo-400 transition-colors">15m</button>
                    <button onClick={() => setTimerSeconds(25 * 60)} className="text-xs font-medium text-zinc-500 hover:text-indigo-400 transition-colors">25m</button>
                    <button onClick={() => setTimerSeconds(45 * 60)} className="text-xs font-medium text-zinc-500 hover:text-indigo-400 transition-colors">45m</button>
                    <button onClick={() => setTimerSeconds(60 * 60)} className="text-xs font-medium text-zinc-500 hover:text-indigo-400 transition-colors">60m</button>
                </div>
            )}
        </div>
        
        {/* Simplified Sidebar Content */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
            <button 
                onClick={createNewChat}
                className="w-full flex items-center gap-3 px-3 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold text-white transition-all shadow-lg shadow-indigo-900/20 group"
            >
                <div className="w-6 h-6 rounded bg-white/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <i className="fas fa-plus text-xs"></i>
                </div>
                New Session
            </button>

            <div className="h-px bg-zinc-800 w-full my-2"></div>

            <button 
                onClick={() => setShowHistoryModal(true)}
                className="w-full flex items-center justify-between px-4 py-4 bg-zinc-900 border border-zinc-800 hover:border-zinc-600 hover:bg-zinc-800 rounded-xl text-zinc-400 hover:text-white transition-all group"
            >
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 group-hover:bg-zinc-700 flex items-center justify-center text-zinc-500 group-hover:text-zinc-300 transition-colors">
                        <i className="fas fa-layer-group"></i>
                    </div>
                    <div className="text-left">
                        <div className="text-sm font-bold">Your Research</div>
                        <div className="text-[10px] text-zinc-500">{chats.length} Sessions</div>
                    </div>
                </div>
                <i className="fas fa-chevron-right text-xs text-zinc-600 group-hover:text-zinc-400"></i>
            </button>
        </div>

        <div className="p-4 border-t border-zinc-800 space-y-2 bg-zinc-900">
             {/* New Summary Button */}
            <button 
                onClick={() => setShowSummaryModal(true)}
                className="w-full flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-emerald-400 py-2.5 rounded-lg text-sm font-medium transition-colors border border-zinc-700 hover:border-emerald-500/30"
            >
                <i className="fas fa-chart-pie"></i> Daily Summary
            </button>

            <button 
                onClick={() => setShowMusicModal(true)}
                className="w-full flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 py-2.5 rounded-lg text-sm font-medium transition-colors border border-zinc-700"
            >
                <i className="fas fa-headphones-simple"></i> Study Audio
            </button>
            {activeChat && (
                <button 
                    onClick={handleExportChat}
                    className="w-full flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 py-2.5 rounded-lg text-sm font-medium transition-colors border border-zinc-700"
                >
                    <i className="fas fa-download"></i> Export Notes
                </button>
            )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full relative bg-zinc-950">
        {/* Header (Mobile Only) */}
        <div className="md:hidden flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-900">
            <button onClick={() => setShowSidebar(true)} className="text-zinc-400">
                <i className="fas fa-bars"></i>
            </button>
            <span className="font-semibold text-zinc-200 truncate max-w-[200px]">{activeChat?.title || 'Scholar'}</span>
            <div className={`w-2 h-2 rounded-full ${isProcessing ? 'bg-indigo-500 animate-pulse' : 'bg-emerald-500'}`}></div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-10 space-y-8 scroll-smooth">
            {activeChat ? (
                <>
                    {activeChat.messages.map((msg) => (
                        <MessageItem key={msg.id} message={msg} />
                    ))}
                    
                    {/* Empty State / Suggested Prompts */}
                    {activeChat.messages.length <= 1 && (
                        <div className="mt-12 max-w-2xl mx-auto opacity-0 animate-[fadeIn_0.5s_ease-out_forwards]">
                            <h3 className="text-center text-zinc-500 text-sm font-bold uppercase tracking-widest mb-6">Quick Starters</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <QuickPrompt icon="fa-list-check" text="Draft an outline for an essay about..." />
                                <QuickPrompt icon="fa-glasses" text="Summarize this concept simply: " />
                                <QuickPrompt icon="fa-lightbulb" text="Brainstorm research topics for..." />
                                <QuickPrompt icon="fa-spell-check" text="Check this text for grammar errors: " />
                            </div>
                        </div>
                    )}
                </>
            ) : (
                <div className="h-full flex flex-col items-center justify-center text-zinc-600">
                    <div className="w-20 h-20 bg-zinc-900 rounded-full flex items-center justify-center mb-6 border border-zinc-800">
                        <i className="fas fa-graduation-cap text-3xl opacity-50"></i>
                    </div>
                    <p className="text-lg font-medium">Select or create a research session</p>
                </div>
            )}
            
            {isProcessing && (
                <div className="flex justify-start animate-pulse">
                    <div className="bg-zinc-800 rounded-2xl rounded-bl-none px-6 py-4 border border-zinc-700 flex gap-2 items-center">
                        <span className="text-xs text-zinc-400 font-medium">Researching</span>
                        <div className="flex gap-1">
                            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"></div>
                            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce delay-75"></div>
                            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce delay-150"></div>
                        </div>
                    </div>
                </div>
            )}
            <div ref={chatEndRef}></div>
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-6 bg-zinc-950 border-t border-zinc-800/50 backdrop-blur-sm">
            <div className={`max-w-4xl mx-auto relative flex items-end gap-2 bg-zinc-900 border rounded-2xl p-2 focus-within:ring-2 focus-within:ring-indigo-500/30 transition-all shadow-lg ${isListening ? 'border-red-500/50 shadow-red-500/10' : 'border-zinc-700 focus-within:border-indigo-500'}`}>
                
                {/* Microphone Button */}
                <button
                    onClick={toggleListening}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
                    title={isListening ? "Stop Listening" : "Voice Input"}
                >
                    <i className={`fas ${isListening ? 'fa-microphone-slash' : 'fa-microphone'}`}></i>
                </button>

                <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                        }
                    }}
                    placeholder={isListening ? "Listening..." : "Ask a research question..."}
                    className="w-full bg-transparent text-zinc-100 placeholder-zinc-500 px-2 py-3 focus:outline-none resize-none min-h-[50px] max-h-[150px] custom-scrollbar"
                    rows={1}
                />
                <div className="pb-1 pr-1">
                    <button 
                        onClick={() => handleSendMessage()}
                        disabled={!input.trim() || isProcessing}
                        className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-700 disabled:text-zinc-500 text-white w-10 h-10 rounded-xl flex items-center justify-center transition-all shadow-md"
                    >
                        <i className="fas fa-arrow-up text-sm"></i>
                    </button>
                </div>
            </div>
            <div className="text-center mt-3 text-[10px] text-zinc-600 font-medium uppercase tracking-wider">
                MaceBox Scholar can make mistakes. Always verify academic sources.
            </div>
        </div>

        {/* Modals */}
        <MusicPlayer isOpen={showMusicModal} onClose={() => setShowMusicModal(false)} />
        <SummaryModal 
            isOpen={showSummaryModal} 
            onClose={() => setShowSummaryModal(false)} 
            totalFocusSeconds={totalFocusTime}
            todaysSessions={getTodaysSessions()}
        />
        <HistoryModal 
            isOpen={showHistoryModal}
            onClose={() => setShowHistoryModal(false)}
            chats={chats}
            activeChatId={activeChatId}
            onSelectChat={setActiveChatId}
            onDeleteChat={deleteChat}
        />
      </main>
    </div>
  );
}

export default App;