import { useEffect, useState } from 'react';
import {
    User,
    Save,
    Bell,
    Shield,
    Palette,
    RefreshCcw,
    CheckCircle2,
    AlertCircle,
    Volume2,
} from 'lucide-react';

interface AppSettings {
    teacher_name: string;
    teacher_email: string;
    department: string;
    phone: string | null;

    class_name: string;
    class_code: string;
    semester: string;

    attention_threshold: number;
    noise_threshold_db: number;

    phone_alert_enabled: boolean;
    email_notifications: boolean;

    language: string;
    timezone: string;
    date_format: string;
}

export default function Settings() {
    const [settings, setSettings] = useState<AppSettings>({
        teacher_name: 'Default Teacher',
        teacher_email: 'admin@gmail.com',
        department: 'Computer Science',
        phone: '',

        class_name: 'AI Classroom',
        class_code: 'CS-001',
        semester: 'Spring 2026',

        attention_threshold: 70,
        noise_threshold_db: 70,

        phone_alert_enabled: true,
        email_notifications: false,

        language: 'English',
        timezone: 'Asia/Karachi',
        date_format: 'YYYY-MM-DD',
    });

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const updateField = <K extends keyof AppSettings>(
        key: K,
        value: AppSettings[K]
    ) => {
        setSettings((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

const loadSettings = async () => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
        let res = await fetch('/api/settings');

        // fallback if proxy/backend redirects or route has slash
        if (!res.ok) {
            res = await fetch('/api/settings/');
        }

        const data = await res.json();

        console.log('Settings response:', data);

        if (!res.ok) {
            throw new Error(data.detail || 'Could not load settings');
        }

        if (!data.settings) {
            throw new Error('Settings response missing settings object');
        }

        setSettings((prev) => ({
            ...prev,
            ...data.settings,
            phone: data.settings.phone || '',
        }));

    } catch (err) {
        console.error('Settings load error:', err);
        setError('Could not load settings from backend. Check /api/settings in browser.');

    } finally {
        setLoading(false);
    }
};

    const saveSettings = async () => {
        setSaving(true);
        setError('');
        setMessage('');

        try {
            const res = await fetch('/api/settings', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(settings),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.detail || 'Could not save settings');
            }

            setSettings({
                ...settings,
                ...data.settings,
                phone: data.settings.phone || '',
            });

            setMessage('Settings saved successfully. Noise threshold updated live.');

            window.dispatchEvent(
                new CustomEvent('app-settings-updated', {
                    detail: data.settings,
                })
            );

        } catch (err) {
            console.error('Settings save error:', err);
            setError('Could not save settings.');

        } finally {
            setSaving(false);
        }
    };

    useEffect(() => {
        loadSettings();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                    <div>
                        <h2 className="text-gray-900 dark:text-white text-2xl font-black mb-2">
                            Settings
                        </h2>

                        <p className="text-gray-500 dark:text-gray-400">
                            Configure teacher profile, classroom info, and live alert thresholds.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={loadSettings}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gray-900 hover:bg-black text-white font-bold transition disabled:opacity-60"
                    >
                        <RefreshCcw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                        Reload
                    </button>
                </div>

                {message && (
                    <div className="mt-5 flex items-center gap-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 rounded-xl p-4 font-bold">
                        <CheckCircle2 className="w-5 h-5" />
                        {message}
                    </div>
                )}

                {error && (
                    <div className="mt-5 flex items-center gap-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl p-4 font-bold">
                        <AlertCircle className="w-5 h-5" />
                        {error}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Profile Section */}
                <div className="lg:col-span-1">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <User className="w-5 h-5 text-blue-600" />
                            <h3 className="text-gray-900 dark:text-white font-black">
                                Profile Information
                            </h3>
                        </div>

                        <div className="flex flex-col items-center mb-6">
                            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-black text-2xl mb-3">
                                {settings.teacher_name?.charAt(0)?.toUpperCase() || 'T'}
                            </div>

                            <p className="text-gray-900 dark:text-white font-black">
                                {settings.teacher_name}
                            </p>

                            <p className="text-gray-500 dark:text-gray-400 text-sm">
                                {settings.department}
                            </p>
                        </div>

                        <div className="space-y-4">
                            <TextInput
                                label="Full Name"
                                value={settings.teacher_name}
                                onChange={(value) => updateField('teacher_name', value)}
                            />

                            <TextInput
                                label="Email"
                                type="email"
                                value={settings.teacher_email}
                                onChange={(value) => updateField('teacher_email', value)}
                            />

                            <TextInput
                                label="Department"
                                value={settings.department}
                                onChange={(value) => updateField('department', value)}
                            />

                            <TextInput
                                label="Phone Number"
                                value={settings.phone || ''}
                                onChange={(value) => updateField('phone', value)}
                            />
                        </div>
                    </div>
                </div>

                {/* Main Settings */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Alert Thresholds */}
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <Bell className="w-5 h-5 text-orange-600" />
                            <h3 className="text-gray-900 dark:text-white font-black">
                                Alert Thresholds
                            </h3>
                        </div>

                        <div className="space-y-8">
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="text-gray-700 dark:text-gray-300 font-bold">
                                        Attention Threshold
                                    </label>

                                    <span className="text-blue-600 dark:text-blue-400 font-black">
                                        {settings.attention_threshold}%
                                    </span>
                                </div>

                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={settings.attention_threshold}
                                    onChange={(e) => updateField('attention_threshold', Number(e.target.value))}
                                    className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                />

                                <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">
                                    Alert when class attention drops below this level.
                                </p>
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="text-gray-700 dark:text-gray-300 font-bold">
                                        Noise Level Threshold
                                    </label>

                                    <span className="text-orange-600 dark:text-orange-400 font-black">
                                        {settings.noise_threshold_db} dB
                                    </span>
                                </div>

                                <input
                                    type="range"
                                    min="30"
                                    max="100"
                                    value={settings.noise_threshold_db}
                                    onChange={(e) => updateField('noise_threshold_db', Number(e.target.value))}
                                    className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-orange-600"
                                />

                                <div className="mt-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-xl p-4 flex gap-3">
                                    <Volume2 className="w-5 h-5 text-orange-600 dark:text-orange-300 flex-shrink-0 mt-0.5" />

                                    <p className="text-sm text-orange-700 dark:text-orange-300 font-medium">
                                        This value is used by backend audio processing in real time.
                                        The frontend camera page will also show this threshold under the noise meter.
                                    </p>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-4">
                                <ToggleRow
                                    title="Phone Detection Alerts"
                                    subtitle="Get notified when phones are detected"
                                    enabled={settings.phone_alert_enabled}
                                    onClick={() => updateField('phone_alert_enabled', !settings.phone_alert_enabled)}
                                />

                                <ToggleRow
                                    title="Email Notifications"
                                    subtitle="Receive alert summaries via email"
                                    enabled={settings.email_notifications}
                                    onClick={() => updateField('email_notifications', !settings.email_notifications)}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Class Configuration */}
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <Shield className="w-5 h-5 text-green-600" />
                            <h3 className="text-gray-900 dark:text-white font-black">
                                Class Configuration
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <TextInput
                                label="Class Name"
                                value={settings.class_name}
                                onChange={(value) => updateField('class_name', value)}
                            />

                            <TextInput
                                label="Class Code"
                                value={settings.class_code}
                                onChange={(value) => updateField('class_code', value)}
                            />

                            <TextInput
                                label="Semester"
                                value={settings.semester}
                                onChange={(value) => updateField('semester', value)}
                            />

                            <ReadOnlyInput
                                label="Noise Threshold"
                                value={`${settings.noise_threshold_db} dB`}
                            />
                        </div>
                    </div>

                    {/* System Preferences */}
                    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-3 mb-6">
                            <Palette className="w-5 h-5 text-purple-600" />
                            <h3 className="text-gray-900 dark:text-white font-black">
                                System Preferences
                            </h3>
                        </div>

                        <div className="space-y-4">
                            <SelectInput
                                label="Language"
                                value={settings.language}
                                onChange={(value) => updateField('language', value)}
                                options={['English']}
                            />

                            <SelectInput
                                label="Timezone"
                                value={settings.timezone}
                                onChange={(value) => updateField('timezone', value)}
                                options={['Asia/Karachi', 'UTC']}
                            />

                            <SelectInput
                                label="Date Format"
                                value={settings.date_format}
                                onChange={(value) => updateField('date_format', value)}
                                options={['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY']}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={saveSettings}
                            disabled={saving}
                            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg hover:shadow-xl font-black disabled:opacity-60"
                        >
                            <Save className="w-5 h-5" />
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function TextInput({
    label,
    value,
    onChange,
    type = 'text',
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    type?: string;
}) {
    return (
        <div>
            <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2">
                {label}
            </label>

            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-700 dark:text-white outline-none"
            />
        </div>
    );
}

function ReadOnlyInput({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <div>
            <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2">
                {label}
            </label>

            <input
                type="text"
                value={value}
                readOnly
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-gray-100 dark:bg-gray-700 dark:text-white outline-none"
            />
        </div>
    );
}

function SelectInput({
    label,
    value,
    onChange,
    options,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: string[];
}) {
    return (
        <div>
            <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2">
                {label}
            </label>

            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-700 dark:text-white outline-none"
            >
                {options.map((option) => (
                    <option key={option} value={option}>
                        {option}
                    </option>
                ))}
            </select>
        </div>
    );
}

function ToggleRow({
    title,
    subtitle,
    enabled,
    onClick,
}: {
    title: string;
    subtitle: string;
    enabled: boolean;
    onClick: () => void;
}) {
    return (
        <div className="flex items-center justify-between gap-4">
            <div>
                <p className="text-gray-700 dark:text-gray-300 font-bold">
                    {title}
                </p>

                <p className="text-gray-500 dark:text-gray-400 text-sm">
                    {subtitle}
                </p>
            </div>

            <button
                type="button"
                onClick={onClick}
                className={`relative w-12 h-6 rounded-full transition-colors ${
                    enabled ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                }`}
            >
                <span
                    className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        enabled ? 'translate-x-6' : ''
                    }`}
                />
            </button>
        </div>
    );
}