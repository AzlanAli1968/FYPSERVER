import React, { useEffect, useRef, useState } from 'react';
import { 
    Video, List, Activity, X, Volume2, AlertTriangle, 
    ChevronDown, ChevronUp, User, Camera
} from 'lucide-react';
const API_URL = '';
const POLL_INTERVAL = 2000;
const VOICE_WARNING_COOLDOWN = 15000;



// ================= TYPES =================
interface StudentStatus {
    name: string;
    current_status: string[];
    counts: {
        talking: number;
        head_turn: number;
        hand_raised: number;
        phone_usage: number;
    };
    last_seen: number | null;
    is_present: boolean;
}

// ================= COMPONENT =================
export default function AttendanceMonitor() {
    const [students, setStudents] = useState<Record<string, StudentStatus>>({});
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [classActive, setClassActive] = useState(false);
    const [secondsElapsed, setSecondsElapsed] = useState(0);
    const [sessionSummary, setSessionSummary] = useState<any>(null);
    const [noiseDb, setNoiseDb] = useState(0);
    const [showNoiseAlert, setShowNoiseAlert] = useState(false);
    const [noiseThreshold, setNoiseThreshold] = useState<number>(70);
    
    // Track which tiles are expanded
    const [expandedTiles, setExpandedTiles] = useState<Record<string, boolean>>({});

    // --- NEW CAMERA STATES ---
    const [availableCameras, setAvailableCameras] = useState<string[]>(['main']);
    const [selectedCamera, setSelectedCamera] = useState<string>('main');
    const [isGridView, setIsGridView] = useState(false);

    const studentsRef = useRef<Record<string, StudentStatus>>({});
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const lastVoiceWarningRef = useRef<number>(0);
const voiceUnlockedRef = useRef<boolean>(false);

    const formatDuration = (totalSeconds: number) => {
        const rounded = Math.round(totalSeconds || 0);
        if (rounded === 0) return "0s";
        const m = Math.floor(rounded / 60);
        const s = rounded % 60;
        return m > 0 ? `${m}m ${s}s` : `${s}s`;
    };

    const getGridConfig = (count: number) => {
        if (count <= 1) return "grid-cols-1";
        if (count <= 4) return "grid-cols-2";
        if (count <= 6) return "grid-cols-3";
        return "grid-cols-4";
    };

    const getDisplaySlots = () => {
        const count = availableCameras.length;
        if (count <= 1) return availableCameras;
        let target = 4;
        if (count > 4) target = 6;
        if (count > 6) target = 8;
        return [...availableCameras, ...Array(target - count).fill(null)];
    };

    // ================= WEBSOCKET & CANVAS OVERLAY =================
useEffect(() => {
    if (!classActive || isGridView) return;

    const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws';

    const ws = new WebSocket(
        `${wsProtocol}://${window.location.host}/api/ws/detections/${selectedCamera}`
    );
    
    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        drawBoxes(data.detections);
    };

    return () => ws.close();
}, [selectedCamera, classActive, isGridView]);

const drawBoxes = (detections: any[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    detections.forEach(det => {
        const [x, y, width, height] = det.box;
        ctx.strokeStyle = '#00FF00';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, width, height);
        
        ctx.fillStyle = '#00FF00';
        ctx.font = 'bold 16px Arial';
        ctx.fillText(`${det.name} - ${det.status}`, x, y > 20 ? y - 5 : y + 20);
    });
};
// ================= POLLING =================
useEffect(() => {
    const fetchCameras = async () => {
        try {
            // Ensure this matches your vite proxy!
            const res = await fetch('/api/cameras');
            if (!res.ok) {
                console.error("Failed to fetch cameras. Status:", res.status);
                return;
            }
            const data = await res.json();
            console.log("Cameras received:", data.cameras); // Check this in F12 Console
            
            if (data.cameras && Array.isArray(data.cameras)) {
                setAvailableCameras(data.cameras);
                // Select the first one available
                setSelectedCamera(data.cameras[0]);
            }
        } catch (err) {
            console.error("Error fetching camera list:", err);
        }
    };
    fetchCameras();
}, []);

    const formatTime = (secs: number) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

const fetchStatus = async () => {
    if (!classActive) return;

    try {
        const res = await fetch('/api/status');

        if (!res.ok) {
            throw new Error(`API error: ${res.status}`);
        }

        const data = await res.json();

        console.log("DEBUG: Data from /status:", data);

        const list: StudentStatus[] = data.status || [];

        // ---------------- AUDIO NOISE UPDATE ----------------
        if (data.noise) {
            const currentDb = Number(data.noise.current_db || 0);
            const backendAlert = Boolean(data.noise.is_alert);

            const thresholdFromBackend =
                data.noise.threshold_db !== undefined
                    ? Number(data.noise.threshold_db)
                    : noiseThreshold;

            setNoiseThreshold(thresholdFromBackend);
            setNoiseDb(currentDb);

            const shouldWarn =
                backendAlert || currentDb >= thresholdFromBackend;

            if (shouldWarn) {
                console.log(
                    "Noise warning triggered:",
                    currentDb,
                    "Threshold:",
                    thresholdFromBackend
                );

                setShowNoiseAlert(true);
                triggerVoiceWarning();

                setTimeout(() => {
                    setShowNoiseAlert(false);
                }, 4500);
            }
        }

        // ---------------- STUDENT STATUS UPDATE ----------------
        list.forEach((s) => {
            studentsRef.current[s.name] = s;
        });

        setStudents({ ...studentsRef.current });
        setError(null);

    } catch (err) {
        console.error("DEBUG: FetchStatus crashed:", err);
        setError('Backend processing error');
    }
};
    const triggerVoiceWarning = () => {
    if (!('speechSynthesis' in window)) {
        console.warn("Speech synthesis is not supported in this browser.");
        return;
    }

    const now = Date.now();

    // Prevent warning every 2 seconds
    if (now - lastVoiceWarningRef.current < VOICE_WARNING_COOLDOWN) {
        return;
    }

    lastVoiceWarningRef.current = now;

    const synth = window.speechSynthesis;

    // Helps Chrome if speech engine is paused/stuck
    synth.cancel();
    synth.resume();

    const utterance = new SpeechSynthesisUtterance(
        "Warning. Classroom noise level is too high. Please quiet down."
    );

    utterance.lang = "en-US";
    utterance.pitch = 1;
    utterance.rate = 0.9;
    utterance.volume = 1;

    utterance.onstart = () => {
        console.log("Voice warning started");
    };

    utterance.onerror = (event) => {
        console.error("Voice warning error:", event);
    };

    synth.speak(utterance);
};

const startClass = async () => {
    setLoading(true);
    setError(null); // Clear previous errors
    
    try {
        studentsRef.current = {};
        setStudents({});
        setExpandedTiles({});
        setSecondsElapsed(0);
        setSessionSummary(null);

        // Relative path calls the proxy -> forwards to backend
        const res = await fetch('/api/class/start', { method: 'POST' });
        
        if (!res.ok) throw new Error('Failed to start session');
        
        setClassActive(true);
    } catch (err) {
        console.error("Error starting class:", err);
        setError("Backend not reachable. Ensure the server is running.");
    } finally {
        setLoading(false);
    }
};

    const handleStopClass = async () => {
    setLoading(true);
    try {
        const response = await fetch('/api/class/stop', { method: 'POST' });
        
        if (!response.ok) throw new Error('Failed to stop session');
        
        const data = await response.json();
        
        if (data.report) {
            setSessionSummary(data);
        }
        
        setClassActive(false);
        studentsRef.current = {};
        setStudents({});

        // ADD THIS TO handleStopClass:
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx?.clearRect(0, 0, canvas.width, canvas.height);
        }
    } catch (err) {
        console.error("Error stopping class:", err);
        setError("Failed to stop session. Check backend connection.");
    } finally {
        setLoading(false);
    }
};

    // ================= POLLING =================
    useEffect(() => {
        if (!classActive) return;
        fetchStatus();
        const interval = setInterval(fetchStatus, POLL_INTERVAL);
        return () => clearInterval(interval);
    }, [classActive]);

    // ================= DYNAMIC SORTING LOGIC =================
    const sortedStudents = Object.values(students).sort((a, b) => {
        // 1. Absent students sink to the bottom
        if (a.is_present !== b.is_present) return a.is_present ? -1 : 1;

        // 2. Phone usage snaps to the absolute top
        const aPhoneActive = a.current_status.includes('phone_usage') ? 1 : 0;
        const bPhoneActive = b.current_status.includes('phone_usage') ? 1 : 0;
        if (aPhoneActive !== bPhoneActive) return bPhoneActive - aPhoneActive;

        // 3. Talking snaps right below phone usage
        const aTalkActive = a.current_status.includes('talking') ? 1 : 0;
        const bTalkActive = b.current_status.includes('talking') ? 1 : 0;
        if (aTalkActive !== bTalkActive) return bTalkActive - aTalkActive;

        // 4. Sort by highest historical phone offenses
        if (b.counts.phone_usage !== a.counts.phone_usage) {
            return b.counts.phone_usage - a.counts.phone_usage;
        }

        // 5. Sort by total activity (most active/distracted overall on top)
        const aTotal = a.counts.talking + a.counts.head_turn + a.counts.hand_raised;
        const bTotal = b.counts.talking + b.counts.head_turn + b.counts.hand_raised;
        return bTotal - aTotal;
    });

    const toggleTile = (name: string) => {
        setExpandedTiles(prev => ({
            ...prev,
            [name]: !prev[name]
        }));
    };

    // ================= HELPERS =================
    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'phone_usage': return { bg: 'bg-red-100', text: 'text-red-700', label: '📱 Using Phone', ring: 'border-red-500' };
            case 'talking': return { bg: 'bg-orange-100', text: 'text-orange-700', label: '🗣 Talking', ring: 'border-orange-400' };
            case 'hand_raised': return { bg: 'bg-blue-100', text: 'text-blue-700', label: '✋ Hand Raised', ring: 'border-blue-400' };
            case 'head_turn': return { bg: 'bg-yellow-100', text: 'text-yellow-700', label: '👀 Distracted', ring: 'border-yellow-400' };
            default: return { bg: 'bg-gray-100', text: 'text-gray-700', label: 'Idle', ring: 'border-gray-200' };
        }
    };

    // ================= UI =================
    return (
        <div className="space-y-6 relative max-w-7xl mx-auto p-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
{/* ---------------- VIDEO FEED (LEFT SIDE) ---------------- */}
                <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-2xl font-black text-gray-800 flex items-center">
                            <Video className="w-6 h-6 mr-3 text-blue-500" />
                            {isGridView ? 'Multi-Cam Monitor' : 'Live Surveillance'}
                        </h3>
                        
                        <div className="flex items-center gap-3">
                            <button 
                                onClick={() => setIsGridView(!isGridView)}
                                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-black uppercase transition"
                            >
                                {isGridView ? 'Single View' : 'Grid View'}
                            </button>
                            {classActive && (
                                <span className="flex items-center text-xs font-bold text-red-500 bg-red-50 px-3 py-1 rounded-full border border-red-100">
                                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse mr-2" />
                                    REC
                                </span>
                            )}
                        </div>
                    </div>

                    {/* --- CAMERA SWITCHER TABS (Only in Single View) --- */}
                    {!isGridView && availableCameras.length > 1 && (
                        <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-hide">
                            {availableCameras.map(cam => (
                                <button
                                    key={cam}
                                    onClick={() => setSelectedCamera(cam)}
                                    className={`flex items-center px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                                        selectedCamera === cam ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-50 text-gray-500 border'
                                    }`}
                                >
                                    <Camera className="w-4 h-4 mr-2" />
                                    {cam.toUpperCase()}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* --- MAIN DISPLAY AREA (GRID OR SINGLE) --- */}
                    <div className="rounded-2xl overflow-hidden bg-gray-900 border-4 border-gray-50 aspect-video flex items-center justify-center shadow-inner relative">
                        {!classActive ? (
                            <p className="text-gray-400 font-medium">Camera Offline</p>
                        ) : isGridView ? (
                            <div className={`grid w-full h-full gap-2 p-2 ${getGridConfig(availableCameras.length)}`}>
                                {getDisplaySlots().map((cam, idx) => (
                                    <div key={idx} className="bg-black rounded-lg overflow-hidden flex items-center justify-center relative border border-gray-800">
                                        {cam ? (
                                            <>
              <img src={`/api/video/${cam}`} className="w-full h-full object-cover border-none pointer-events-none" alt={cam} />
                                                <div className="absolute bottom-2 left-2 bg-black/60 text-[10px] text-white px-2 py-0.5 rounded font-bold uppercase">{cam}</div>
                                            </>
                                        ) : (
                                            <div className="text-gray-700 text-[10px] font-black uppercase tracking-widest">No Signal</div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="relative w-full h-full">
    <img 
    src={`/api/video/${selectedCamera}`} 
    className="w-full h-full object-cover border-none pointer-events-none" 
    alt={selectedCamera} 
/>
</div>
                        )}
                    </div>                    
<div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
    {!classActive ? (
        <button
            onClick={startClass}
            className="w-full sm:w-auto px-10 py-4 bg-green-600 text-white rounded-2xl text-lg font-bold shadow-lg shadow-green-200 hover:bg-green-700 transition transform hover:-translate-y-1"
        >
            ▶ Start Session
        </button>
    ) : (
        <>
            <button
                onClick={handleStopClass}
                className="w-full sm:w-auto px-10 py-4 bg-red-600 text-white rounded-2xl text-lg font-bold shadow-lg shadow-red-200 hover:bg-red-700 transition transform hover:-translate-y-1"
            >
                ⏹ End Session
            </button>

            <div className="flex items-center gap-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-6 py-3 rounded-2xl w-full sm:w-auto">
                <div className="text-center border-r border-gray-200 dark:border-gray-700 pr-4">
                    <p className="text-[10px] uppercase text-gray-400 dark:text-gray-500 font-bold">
                        Duration
                    </p>

                    <p className="font-mono font-bold text-lg text-gray-700 dark:text-gray-200">
                        {formatTime(secondsElapsed)}
                    </p>
                </div>

                <div className="flex-1 flex flex-col min-w-[180px]">
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] uppercase text-gray-400 dark:text-gray-500 font-bold flex items-center">
                            <Volume2 className="w-3 h-3 mr-1" />
                            Noise
                        </span>

                        <span
                            className={`text-xs font-mono font-bold ${
                                noiseDb >= noiseThreshold
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-gray-600 dark:text-gray-300'
                            }`}
                        >
                            {noiseDb} dB
                        </span>
                    </div>

                    <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                            className={`h-full transition-all duration-300 ${
                                noiseDb >= noiseThreshold
                                    ? 'bg-red-500'
                                    : 'bg-blue-500'
                            }`}
                            style={{
                                width: `${Math.min(noiseDb, 100)}%`,
                            }}
                        />
                    </div>

                    <div className="flex items-center justify-between mt-1">
                        <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold">
                            Alert threshold
                        </p>

                        <p className="text-[10px] text-orange-600 dark:text-orange-400 font-black">
                            {noiseThreshold} dB
                        </p>
                    </div>
                </div>
            </div>
        </>
    )}
</div>

                </div>
                {/* ---------------- AUTO-SORTING TILES (RIGHT SIDE) ---------------- */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col max-h-[800px]">
                    <h3 className="text-xl font-black text-gray-800 mb-6 flex items-center">
                        <Activity className="w-5 h-5 mr-3 text-purple-500" />
                        Live Status
                        <span className="ml-auto text-xs font-medium text-gray-400 bg-gray-100 px-2 py-1 rounded-md">
                            Auto-Sorting
                        </span>
                    </h3>
                    
                    {error && <p className="text-red-500 text-sm mb-4 bg-red-50 p-3 rounded-xl">{error}</p>}
                    
                    {!classActive ? (
                        <div className="flex-1 flex items-center justify-center border-2 border-dashed border-gray-100 rounded-2xl">
                            <p className="text-gray-400 font-medium">Session inactive</p>
                        </div>
                    ) : sortedStudents.length === 0 ? (
                        <div className="flex-1 flex items-center justify-center border-2 border-dashed border-gray-100 rounded-2xl">
                            <p className="text-gray-400 font-medium">No faces detected</p>
                        </div>
                    ) : (
                        <div className="flex-1 overflow-y-auto pr-2 space-y-3 pb-4">
                            {sortedStudents.map((s) => {
                                const activeStatus = s.current_status?.includes('phone_usage') 
                                    ? 'phone_usage' : (s.current_status?.[0] || 'idle');
                                    
                                const style = getStatusStyle(activeStatus);
                                const isExpanded = expandedTiles[s.name] || false;

                                return (
                                    <div 
                                        key={s.name} 
                                        className={`transition-all duration-300 ease-in-out border-2 rounded-2xl bg-white
                                            ${!s.is_present ? 'opacity-50 grayscale border-gray-100' : style.ring} 
                                            shadow-sm hover:shadow-md`}
                                    >
                                        {/* COMPACT TILE HEADER (ALWAYS VISIBLE) */}
                                        <button 
                                            onClick={() => toggleTile(s.name)}
                                            className="w-full flex items-center justify-between p-4 cursor-pointer focus:outline-none"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-full ${s.is_present ? style.bg : 'bg-gray-100'} ${s.is_present ? style.text : 'text-gray-400'}`}>
                                                    <User className="w-5 h-5" />
                                                </div>
                                                <div className="text-left">
                                                    <p className="font-bold text-gray-800 text-lg leading-none">{s.name}</p>
                                                    {!s.is_present && <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Away from Camera</span>}
                                                </div>
                                            </div>
                                            
                                            <div className="flex items-center gap-3">
                                                {s.is_present && (
                                                    <span className={`px-3 py-1.5 rounded-xl text-xs font-bold ${style.bg} ${style.text}`}>
                                                        {style.label}
                                                    </span>
                                                )}
                                                {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                                            </div>
                                        </button>
{/* EXPANDED DETAILED STATS - ONLY RENDER WHEN EXPANDED */}
{isExpanded && (
    <div className="overflow-hidden transition-all duration-300 ease-in-out">
        <div className="p-4 bg-gray-50 border-t border-gray-100">
            <div className="grid grid-cols-2 gap-3">
                <div className="bg-white p-3 rounded-xl border border-gray-200 flex justify-between items-center shadow-sm">
                    <span className="text-xs font-bold text-gray-500 uppercase">🗣 Talk</span>
                    <span className="font-mono font-black text-gray-700">
                        {formatDuration(s.counts.talking)}
                    </span>
                </div>

                <div className="bg-white p-3 rounded-xl border border-gray-200 flex justify-between items-center shadow-sm">
                    <span className="text-xs font-bold text-gray-500 uppercase">✋ Hands</span>
                    <span className="font-mono font-black text-gray-700">
                        {s.counts.hand_raised}
                    </span>
                </div>

                <div className="bg-white p-3 rounded-xl border border-gray-200 flex justify-between items-center shadow-sm">
                    <span className="text-xs font-bold text-gray-500 uppercase">👀 Head</span>
                    <span className="font-mono font-black text-gray-700">
                        {formatDuration(s.counts.head_turn)}
                    </span>
                </div>

                <div className={`bg-white p-3 rounded-xl border flex justify-between items-center shadow-sm ${
                    s.counts.phone_usage > 0 ? 'border-red-300 bg-red-50' : 'border-gray-200'
                }`}>
                    <span className={`text-xs font-bold uppercase ${
                        s.counts.phone_usage > 0 ? 'text-red-600' : 'text-gray-500'
                    }`}>
                        📱 Phone
                    </span>
                    <span className={`font-mono font-black ${
                        s.counts.phone_usage > 0 ? 'text-red-600' : 'text-gray-700'
                    }`}>
                        {formatDuration(s.counts.phone_usage)}
                    </span>
                </div>
            </div>
        </div>
    </div>
)}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* ---------------- POPUPS AND MODALS ---------------- */}
            {showNoiseAlert && (
                <div className="fixed top-10 left-1/2 transform -translate-x-1/2 z-[60] animate-bounce">
                    <div className="bg-red-600 text-white px-8 py-4 rounded-full shadow-2xl border-4 border-red-200 flex items-center gap-4">
                        <AlertTriangle className="w-8 h-8 animate-pulse" />
                        <div>
                            <h2 className="text-xl font-black uppercase tracking-widest">Too Loud!</h2>
                            <p className="text-sm font-medium opacity-90">Automated warning triggered.</p>
                        </div>
                    </div>
                </div>
            )}

            {sessionSummary && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-[2rem] p-10 max-w-4xl w-full shadow-2xl overflow-hidden relative">
                        <button onClick={() => setSessionSummary(null)} className="absolute top-8 right-8 p-3 bg-gray-50 hover:bg-gray-100 rounded-full transition">
                            <X className="w-6 h-6 text-gray-500" />
                        </button>
                        
                        <div className="mb-8">
                            <h2 className="text-4xl font-black text-gray-900 tracking-tight">Session Report</h2>
                            <p className="text-lg text-gray-500 font-medium mt-1">Duration: {sessionSummary.duration}</p>
                        </div>

                        <div className="border border-gray-200 rounded-3xl overflow-hidden bg-gray-50">
                            <table className="w-full text-left">
                                <thead className="bg-white border-b border-gray-200">
                                    <tr className="text-xs font-black text-gray-400 uppercase tracking-widest">
                                        <th className="p-5">Student</th>
                                        <th className="p-5 text-center">Talk</th>
                                        <th className="p-5 text-center">Head Turn</th>
                                        <th className="p-5 text-center">Hands</th>
                                        <th className="p-5 text-center text-red-400">Phone</th>
                                        <th className="p-5 text-center">Present Time</th>
                                        <th className="p-5 text-center">Attendance %</th>
                                        <th className="p-5 text-center">Status</th>
                                    </tr>
                                </thead>
<tbody className="divide-y divide-gray-100">
                                    {sessionSummary.report.map((student: any) => (
                                        <tr key={student.name} className="hover:bg-white transition-colors duration-200">
                                            <td className="p-5 font-black text-gray-800 text-lg flex items-center gap-3">
                                                <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                                                    <User className="w-4 h-4 text-gray-500" />
                                                </div>
                                                {student.name}
                                            </td>
                                            <td className="p-5 text-center font-bold text-gray-600 text-lg">{formatDuration(student.talking)}</td>
                                            <td className="p-5 text-center font-bold text-gray-600 text-lg">{formatDuration(student.head_turn)}</td>
                                            <td className="p-5 text-center font-bold text-gray-600 text-lg">{student.hand_raised}</td>
                                            <td className={`p-5 text-center font-black text-lg ${student.phone_usage > 0 ? 'text-red-500' : 'text-gray-300'}`}>
                                                {formatDuration(student.phone_usage)}
                                            </td>
                                            <td className="p-5 text-center font-bold text-gray-600 text-lg">
    {formatDuration(student.present_duration_seconds)}
</td>

<td className="p-5 text-center font-black text-gray-700 text-lg">
    {student.attendance_percentage}%
</td>

<td className={`p-5 text-center font-black text-lg uppercase ${
    student.attendance_status === 'present'
        ? 'text-green-600'
        : 'text-red-500'
}`}>
    {student.attendance_status}
</td>
                                        </tr>
                                    ))}
                                </tbody>
                                                            </table>
                        </div>

                        <div className="mt-10 flex gap-4">
                            <button onClick={() => window.print()} className="flex-1 bg-gray-900 text-white py-4 rounded-2xl font-bold text-lg hover:bg-black transition shadow-xl shadow-gray-200">
                                Export PDF
                            </button>
                            <button onClick={() => setSessionSummary(null)} className="flex-1 bg-gray-100 text-gray-700 py-4 rounded-2xl font-bold text-lg hover:bg-gray-200 transition">
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}