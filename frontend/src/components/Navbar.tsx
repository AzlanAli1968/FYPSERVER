import { useEffect, useState } from 'react';
import { Menu, Moon, Sun, Bell, User, Settings, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface NavbarProps {
    toggleSidebar: () => void;
    isSidebarCollapsed: boolean;
    isDarkMode: boolean;
    toggleDarkMode: () => void;
}

interface PublicSettings {
    teacher_name: string;
    teacher_email: string;
    department: string;
    noise_threshold_db: number;
    attention_threshold: number;
}

export default function Navbar({ toggleSidebar, isDarkMode, toggleDarkMode }: NavbarProps) {
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [settings, setSettings] = useState<PublicSettings>({
        teacher_name: 'Default Teacher',
        teacher_email: 'admin@gmail.com',
        department: 'Computer Science',
        noise_threshold_db: 70,
        attention_threshold: 70,
    });

    const navigate = useNavigate();

    const loadPublicSettings = async () => {
        try {
            const res = await fetch('/api/settings/public');
            const data = await res.json();

            if (res.ok) {
                setSettings({
                    teacher_name: data.teacher_name || 'Default Teacher',
                    teacher_email: data.teacher_email || 'admin@gmail.com',
                    department: data.department || 'Computer Science',
                    noise_threshold_db: Number(data.noise_threshold_db || 70),
                    attention_threshold: Number(data.attention_threshold || 70),
                });
            }
        } catch (err) {
            console.error('Navbar settings load failed:', err);
        }
    };

    useEffect(() => {
        loadPublicSettings();

        const handler = (event: Event) => {
            const customEvent = event as CustomEvent<PublicSettings>;

            setSettings((prev) => ({
                ...prev,
                ...customEvent.detail,
            }));
        };

        window.addEventListener('app-settings-updated', handler);

        return () => {
            window.removeEventListener('app-settings-updated', handler);
        };
    }, []);

    return (
        <header className="h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
                <button
                    onClick={toggleSidebar}
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                >
                    <Menu className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                </button>

                <div>
                    <h1 className="text-gray-800 dark:text-white font-black">
                        Classroom Monitoring
                    </h1>

                    <p className="text-xs text-gray-400 dark:text-gray-500 font-bold">
                        Noise Limit: {settings.noise_threshold_db} dB
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-4">
                <button
                    onClick={toggleDarkMode}
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                >
                    {isDarkMode ? (
                        <Sun className="w-5 h-5 text-yellow-500" />
                    ) : (
                        <Moon className="w-5 h-5 text-gray-600" />
                    )}
                </button>

                <button className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors relative cursor-pointer">
                    <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
                </button>

                <div className="hidden md:block text-right">
                    <p className="text-sm font-black text-gray-900 dark:text-white">
                        {settings.teacher_name}
                    </p>

                    <p className="text-xs text-gray-500 dark:text-gray-400 font-bold">
                        {settings.department}
                    </p>
                </div>

                <div className="relative">
                    <button
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center hover:ring-2 hover:ring-blue-400 transition-all cursor-pointer"
                    >
                        <span className="text-white font-black">
                            {settings.teacher_name?.charAt(0)?.toUpperCase() || 'T'}
                        </span>
                    </button>

                    {isProfileOpen && (
                        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50">
                            <div className="relative p-6 pb-4 border-b border-gray-200 dark:border-gray-700">
                                <button
                                    onClick={() => {
                                        setIsProfileOpen(false);
                                        navigate('/settings');
                                    }}
                                    className="absolute top-4 right-4 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors cursor-pointer"
                                >
                                    <Settings className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                                </button>

                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                                        <span className="text-white text-2xl font-black">
                                            {settings.teacher_name?.charAt(0)?.toUpperCase() || 'T'}
                                        </span>
                                    </div>

                                    <div>
                                        <h3 className="text-gray-900 dark:text-white font-black">
                                            {settings.teacher_name}
                                        </h3>

                                        <p className="text-gray-500 dark:text-gray-400 text-sm">
                                            {settings.department}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="p-6">
                                <h4 className="text-gray-900 dark:text-white text-sm font-black mb-3">
                                    Personal
                                </h4>

                                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                                    {settings.teacher_email}
                                </p>

                                <div className="flex items-center gap-2 text-sm">
                                    <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                                        <Check className="w-3 h-3 text-white" />
                                    </div>

                                    <span className="text-gray-700 dark:text-gray-300">
                                        Settings synced
                                    </span>
                                </div>

                                <button
                                    onClick={() => {
                                        setIsProfileOpen(false);
                                        navigate('/settings');
                                    }}
                                    className="mt-5 w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition"
                                >
                                    Open Settings
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}