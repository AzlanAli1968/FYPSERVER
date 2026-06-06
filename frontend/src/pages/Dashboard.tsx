// src/pages/Dashboard.tsx

import { useEffect, useMemo, useState } from 'react';
import {
    Users,
    UserCheck,
    Activity,
    AlertCircle,
    TrendingUp,
    Smartphone,
    RefreshCcw,
    BarChart3,
    CheckCircle2,
    Eye,
    Clock,
    MessageCircle,
    Loader2,
    GraduationCap,
} from 'lucide-react';

import AttendanceMonitor from '../components/AttendanceMonitor';

import {
    LineChart,
    Line,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts';

interface SummaryData {
    total_students: number;
    total_classes: number;
    average_attendance: number;
    average_engagement: number;
    average_distraction?: number;
    present_records: number;
    absent_records: number;
    total_phone_seconds: number;
    total_talking_seconds: number;
    total_head_turn_seconds: number;
    total_hand_raises: number;
}

interface ClassReport {
    class_id: number;
    date: string;
    start_time: string;
    end_time: string | null;
    duration_seconds: number;
    total_students: number;
    present_count: number;
    absent_count: number;
    average_attendance: number;
    engagement_percent?: number;
    distraction_percent?: number;
    average_engagement?: number;
    phone_usage_seconds: number;
    talking_seconds: number;
    head_turn_seconds: number;
    hand_raised_count: number;
}

interface StudentReport {
    student_id: number;
    name: string;
    image_url?: string | null;
    total_classes: number;
    present_classes: number;
    absent_classes: number;
    average_attendance: number;
    engagement_percent?: number;
    distraction_percent?: number;
    average_engagement?: number;
    present_duration_seconds: number;
    phone_usage_seconds: number;
    talking_seconds: number;
    head_turn_seconds: number;
    hand_raised_count: number;
    risk_level: string;
}

interface PhoneReport {
    student_id: number;
    name: string;
    image_url?: string | null;
    phone_usage_seconds: number;
    classes_with_phone: number;
    total_classes: number;
    max_phone_seconds: number;
}

export default function Dashboard() {
    const [range, setRange] = useState('week');

    const [summary, setSummary] = useState<SummaryData | null>(null);
    const [classReports, setClassReports] = useState<ClassReport[]>([]);
    const [studentReports, setStudentReports] = useState<StudentReport[]>([]);
    const [phoneReports, setPhoneReports] = useState<PhoneReport[]>([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [lastUpdated, setLastUpdated] = useState('');

    const safeNumber = (value: number | undefined | null) => {
        if (value === undefined || value === null || Number.isNaN(Number(value))) {
            return 0;
        }

        return Number(value);
    };

    const formatDuration = (totalSeconds: number) => {
        const rounded = Math.round(totalSeconds || 0);

        if (rounded <= 0) return '0s';

        const h = Math.floor(rounded / 3600);
        const m = Math.floor((rounded % 3600) / 60);
        const s = rounded % 60;

        if (h > 0) return `${h}h ${m}m`;
        if (m > 0) return `${m}m ${s}s`;

        return `${s}s`;
    };

    const getRangeLabel = () => {
        switch (range) {
            case 'week':
                return 'Last 7 Days';
            case 'month':
                return 'Last 30 Days';
            case 'semester':
                return 'Last 6 Months';
            case 'year':
                return 'Last 12 Months';
            case 'all':
                return 'All Time';
            default:
                return 'Selected Range';
        }
    };

    const fetchJson = async (url: string) => {
        const res = await fetch(url);

        if (!res.ok) {
            throw new Error(`API error: ${res.status}`);
        }

        return await res.json();
    };

    const loadDashboard = async () => {
        setLoading(true);
        setError(null);

        try {
            const query = `range=${range}`;

            const [
                summaryData,
                classesData,
                studentsData,
                phoneData,
            ] = await Promise.all([
                fetchJson(`/api/reports/summary?${query}`),
                fetchJson(`/api/reports/classes?${query}`),
                fetchJson(`/api/reports/students?${query}`),
                fetchJson(`/api/reports/phone-usage?${query}`),
            ]);

            setSummary(summaryData);
            setClassReports(classesData.reports || []);
            setStudentReports(studentsData.reports || []);
            setPhoneReports(phoneData.reports || []);

            setLastUpdated(new Date().toLocaleTimeString());
        } catch (err) {
            console.error('Dashboard load failed:', err);
            setError('Could not load dashboard analytics. Please check backend connection.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [range]);

    const latestClass = useMemo(() => {
        if (classReports.length === 0) return null;

        return [...classReports].sort((a, b) => {
            return new Date(b.start_time || b.date || '').getTime() -
                new Date(a.start_time || a.date || '').getTime();
        })[0];
    }, [classReports]);

    const attendanceTrendData = useMemo(() => {
        return [...classReports]
            .reverse()
            .slice(-7)
            .map((item) => ({
                label: item.date || `Class ${item.class_id}`,
                present: item.present_count || 0,
                absent: item.absent_count || 0,
            }));
    }, [classReports]);

    const engagementTrendData = useMemo(() => {
        return [...classReports]
            .reverse()
            .slice(-8)
            .map((item) => ({
                label: `Class ${item.class_id}`,
                engagement: safeNumber(item.engagement_percent ?? item.average_engagement),
                distraction: safeNumber(item.distraction_percent),
            }));
    }, [classReports]);

    const distractionBreakdownData = useMemo(() => {
        const phone = safeNumber(summary?.total_phone_seconds);
        const headTurn = safeNumber(summary?.total_head_turn_seconds);
        const talking = safeNumber(summary?.total_talking_seconds);

        return [
            { name: 'Phone Usage', value: phone },
            { name: 'Head Turn', value: headTurn },
            { name: 'Talking', value: talking },
        ].filter((item) => item.value > 0);
    }, [summary]);

    const topPhoneStudent = useMemo(() => {
        if (phoneReports.length === 0) return null;

        return [...phoneReports].sort(
            (a, b) => safeNumber(b.phone_usage_seconds) - safeNumber(a.phone_usage_seconds)
        )[0];
    }, [phoneReports]);

    const highRiskStudents = useMemo(() => {
        return studentReports.filter((student) => student.risk_level === 'High');
    }, [studentReports]);

    const lowAttendanceStudents = useMemo(() => {
        return studentReports.filter((student) => safeNumber(student.average_attendance) < 70);
    }, [studentReports]);

    const mostEngagedStudents = useMemo(() => {
        return [...studentReports]
            .sort((a, b) => {
                const bEngagement = safeNumber(b.engagement_percent ?? b.average_engagement);
                const aEngagement = safeNumber(a.engagement_percent ?? a.average_engagement);

                if (bEngagement !== aEngagement) {
                    return bEngagement - aEngagement;
                }

                return safeNumber(b.hand_raised_count) - safeNumber(a.hand_raised_count);
            })
            .slice(0, 5);
    }, [studentReports]);

    const attentionStudents = useMemo(() => {
        return [...new Map(
            [...highRiskStudents, ...lowAttendanceStudents].map((student) => [
                student.student_id,
                student,
            ])
        ).values()].slice(0, 6);
    }, [highRiskStudents, lowAttendanceStudents]);

    const latestAttendanceText = latestClass
        ? `${latestClass.present_count}/${latestClass.total_students}`
        : '0/0';

    const latestAttendancePercent = latestClass?.total_students
        ? Math.round((latestClass.present_count / latestClass.total_students) * 100)
        : 0;

    const totalDistractionSeconds =
        safeNumber(summary?.total_phone_seconds) +
        safeNumber(summary?.total_head_turn_seconds) +
        safeNumber(summary?.total_talking_seconds);

    const pieColors = ['#ef4444', '#f59e0b', '#3b82f6'];

    return (
        <div className="space-y-6">
            {/* HEADER */}
            <div className="dashboard-card-full bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md">
                            <BarChart3 className="w-7 h-7" />
                        </div>

                        <div>
                            <h2 className="text-2xl font-black text-gray-900 dark:text-white">
                                Classroom Dashboard
                            </h2>

                            <p className="text-gray-500 dark:text-gray-400 mt-1">
                                Live monitoring with real saved class analytics.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <select
                            value={range}
                            onChange={(e) => setRange(e.target.value)}
                            className="px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-100 font-bold outline-none"
                        >
                            <option value="week">Last 7 Days</option>
                            <option value="month">Last 30 Days</option>
                            <option value="semester">Last 6 Months</option>
                            <option value="year">Last 12 Months</option>
                            <option value="all">All Time</option>
                        </select>

                        <button
                            onClick={loadDashboard}
                            disabled={loading}
                            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-gray-900 hover:bg-black text-white font-bold transition disabled:opacity-60"
                        >
                            {loading ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <RefreshCcw className="w-5 h-5" />
                            )}
                            Refresh
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="mt-5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl p-4 font-bold">
                        {error}
                    </div>
                )}

                {lastUpdated && (
                    <p className="mt-4 text-xs text-gray-400 dark:text-gray-500 font-bold">
                        Last updated at {lastUpdated}
                    </p>
                )}
            </div>

            {/* LIVE MONITOR */}
            <div className="dashboard-card-full bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                <div className="mb-5">
                    <h3 className="text-xl font-black text-gray-900 dark:text-white">
                        Live Session Monitor
                    </h3>

                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Start a session to track attendance, phone usage, noise, talking, head turns, and hand raises.
                    </p>
                </div>

                <AttendanceMonitor />
            </div>

            {/* TOP REAL STATS */}
            <div className="dashboard-two-col-grid">
                <DashboardStatCard
                    title="Total Students"
                    value={summary?.total_students || 0}
                    helper="Registered students"
                    icon={Users}
                    iconColor="#2563eb"
                    footer={`${summary?.total_classes || 0} classes in ${getRangeLabel()}`}
                />

                <DashboardStatCard
                    title="Latest Attendance"
                    value={latestAttendanceText}
                    helper="Latest saved class"
                    icon={UserCheck}
                    iconColor="#16a34a"
                    footer={`${latestAttendancePercent}% present`}
                />

                <DashboardStatCard
                    title="Avg Engagement"
                    value={`${summary?.average_engagement || 0}%`}
                    helper="Based on hand raise activity"
                    icon={TrendingUp}
                    iconColor="#7c3aed"
                    footer={`${summary?.total_hand_raises || 0} total hand raises`}
                />

                <DashboardStatCard
                    title="Distraction Load"
                    value={`${summary?.average_distraction || 0}%`}
                    helper="Phone + head turn + talking"
                    icon={AlertCircle}
                    iconColor="#f97316"
                    footer={formatDuration(totalDistractionSeconds)}
                />
            </div>

            {/* SECONDARY REAL STATS */}
            <div className="dashboard-two-col-grid">
                <CompactMetric
                    title="Phone Usage"
                    value={formatDuration(summary?.total_phone_seconds || 0)}
                    helper={
                        topPhoneStudent
                            ? `Top: ${topPhoneStudent.name} (${formatDuration(topPhoneStudent.phone_usage_seconds)})`
                            : 'No phone usage detected'
                    }
                    icon={Smartphone}
                    iconColor="#dc2626"
                />

                <CompactMetric
                    title="Talking Time"
                    value={formatDuration(summary?.total_talking_seconds || 0)}
                    helper="Total talking in selected range"
                    icon={MessageCircle}
                    iconColor="#2563eb"
                />

                <CompactMetric
                    title="Head Turn Time"
                    value={formatDuration(summary?.total_head_turn_seconds || 0)}
                    helper="Looking away / distraction duration"
                    icon={Eye}
                    iconColor="#f59e0b"
                />

                <CompactMetric
                    title="Low Attendance"
                    value={lowAttendanceStudents.length}
                    helper="Students below 70% attendance"
                    icon={Clock}
                    iconColor="#9333ea"
                />
            </div>

            {/* CHART GRID */}
            <div className="dashboard-two-col-grid">
                <ChartCard
                    title="Attendance by Class"
                    subtitle="Present and absent students from saved sessions"
                >
                    {attendanceTrendData.length === 0 ? (
                        <EmptyChart message="No attendance records available yet." />
                    ) : (
                        <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={attendanceTrendData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#9CA3AF" opacity={0.25} />
                                <XAxis dataKey="label" stroke="#6B7280" />
                                <YAxis stroke="#6B7280" />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#111827',
                                        border: 'none',
                                        borderRadius: '12px',
                                        color: '#fff',
                                    }}
                                />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="present"
                                    name="Present"
                                    stroke="#16A34A"
                                    strokeWidth={3}
                                    dot={{ fill: '#16A34A' }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="absent"
                                    name="Absent"
                                    stroke="#DC2626"
                                    strokeWidth={3}
                                    dot={{ fill: '#DC2626' }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    )}
                </ChartCard>

                <ChartCard
                    title="Engagement vs Distraction"
                    subtitle="Engagement is hand-raise based"
                >
                    {engagementTrendData.length === 0 ? (
                        <EmptyChart message="No engagement records available yet." />
                    ) : (
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={engagementTrendData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#9CA3AF" opacity={0.25} />
                                <XAxis dataKey="label" stroke="#6B7280" />
                                <YAxis stroke="#6B7280" />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: '#111827',
                                        border: 'none',
                                        borderRadius: '12px',
                                        color: '#fff',
                                    }}
                                />
                                <Legend />
                                <Bar
                                    dataKey="engagement"
                                    name="Engagement %"
                                    fill="#7C3AED"
                                    radius={[8, 8, 0, 0]}
                                />
                                <Bar
                                    dataKey="distraction"
                                    name="Distraction %"
                                    fill="#F97316"
                                    radius={[8, 8, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </ChartCard>

                <ChartCard
                    title="Distraction Breakdown"
                    subtitle="Distraction seconds by type"
                >
                    {distractionBreakdownData.length === 0 ? (
                        <EmptyChart message="No distraction activity detected yet." />
                    ) : (
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={distractionBreakdownData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(0)}%`}
                                    outerRadius={95}
                                    dataKey="value"
                                >
                                    {distractionBreakdownData.map((entry, index) => (
                                        <Cell
                                            key={`cell-${entry.name}`}
                                            fill={pieColors[index % pieColors.length]}
                                        />
                                    ))}
                                </Pie>
                                <Tooltip
                                    formatter={(value: number) => formatDuration(Number(value))}
                                    contentStyle={{
                                        backgroundColor: '#111827',
                                        border: 'none',
                                        borderRadius: '12px',
                                        color: '#fff',
                                    }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </ChartCard>

                <ChartCard
                    title="Classroom Summary"
                    subtitle="Quick overview from saved reports"
                >
                    <div className="space-y-3">
                        <SummaryRow label="Classes Conducted" value={summary?.total_classes || 0} color="blue" />
                        <SummaryRow label="Present Records" value={summary?.present_records || 0} color="green" />
                        <SummaryRow label="Absent Records" value={summary?.absent_records || 0} color="red" />
                        <SummaryRow label="High Risk Students" value={highRiskStudents.length} color="orange" />
                        <SummaryRow label="Total Hand Raises" value={summary?.total_hand_raises || 0} color="purple" />
                    </div>
                </ChartCard>
            </div>

            {/* STUDENT INSIGHTS */}
            <div className="dashboard-two-col-grid">
                <StudentInsightPanel
                    title="Most Engaged Students"
                    subtitle="Ranked by engagement percentage and hand raises"
                    emptyMessage="No student engagement data yet."
                >
                    {mostEngagedStudents.map((student, index) => {
                        const engagement = safeNumber(student.engagement_percent ?? student.average_engagement);

                        return (
                            <StudentInsightRow
                                key={student.student_id}
                                index={index + 1}
                                name={student.name}
                                helper={`${student.hand_raised_count} hand raises`}
                                badge={`${engagement}%`}
                                badgeColor="green"
                            />
                        );
                    })}
                </StudentInsightPanel>

                <StudentInsightPanel
                    title="Students Needing Attention"
                    subtitle="Low attendance or high risk students"
                    emptyMessage="No high-risk students found in this range."
                >
                    {attentionStudents.map((student, index) => (
                        <StudentInsightRow
                            key={student.student_id}
                            index={index + 1}
                            name={student.name}
                            helper={`Attendance: ${student.average_attendance}% • Distraction: ${student.distraction_percent || 0}%`}
                            badge={student.risk_level}
                            badgeColor={student.risk_level === 'High' ? 'red' : 'orange'}
                        />
                    ))}
                </StudentInsightPanel>
            </div>
        </div>
    );
}

function DashboardStatCard({
    title,
    value,
    helper,
    icon: Icon,
    iconColor,
    footer,
}: {
    title: string;
    value: string | number;
    helper: string;
    icon: React.ElementType;
    iconColor: string;
    footer: string;
}) {
    return (
        <div className="dashboard-card-full bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">
                        {title}
                    </p>

                    <h3 className="text-3xl font-black text-gray-900 dark:text-white mt-3">
                        {value}
                    </h3>

                    <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mt-2">
                        {helper}
                    </p>
                </div>

                <div
                    className="w-12 h-12 rounded-xl text-white flex items-center justify-center shadow-sm flex-shrink-0"
                    style={{ backgroundColor: iconColor }}
                >
                    <Icon className="w-6 h-6" />
                </div>
            </div>

            <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-700">
                <p className="text-sm font-bold text-gray-600 dark:text-gray-300">
                    {footer}
                </p>
            </div>
        </div>
    );
}

function CompactMetric({
    title,
    value,
    helper,
    icon: Icon,
    iconColor,
}: {
    title: string;
    value: string | number;
    helper: string;
    icon: React.ElementType;
    iconColor: string;
}) {
    return (
        <div className="dashboard-card-full bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-4">
                <div
                    className="w-11 h-11 rounded-xl text-white flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: iconColor }}
                >
                    <Icon className="w-5 h-5" />
                </div>

                <div className="min-w-0">
                    <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">
                        {title}
                    </p>

                    <h3 className="text-2xl font-black text-gray-900 dark:text-white">
                        {value}
                    </h3>
                </div>
            </div>

            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mt-4 truncate">
                {helper}
            </p>
        </div>
    );
}

function ChartCard({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle: string;
    children: React.ReactNode;
}) {
    return (
        <div className="dashboard-card-full bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="mb-5">
                <h3 className="text-lg font-black text-gray-900 dark:text-white">
                    {title}
                </h3>

                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {subtitle}
                </p>
            </div>

            {children}
        </div>
    );
}

function SummaryRow({
    label,
    value,
    color,
}: {
    label: string;
    value: string | number;
    color: 'blue' | 'green' | 'red' | 'orange' | 'purple';
}) {
    const colors = {
        blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300',
        green: 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300',
        red: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300',
        orange: 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300',
        purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300',
    };

    return (
        <div className={`flex items-center justify-between gap-4 p-4 rounded-xl ${colors[color]}`}>
            <span className="font-bold">
                {label}
            </span>

            <span className="font-black text-lg">
                {value}
            </span>
        </div>
    );
}

function StudentInsightPanel({
    title,
    subtitle,
    emptyMessage,
    children,
}: {
    title: string;
    subtitle: string;
    emptyMessage: string;
    children: React.ReactNode;
}) {
    const hasChildren = Array.isArray(children)
        ? children.length > 0
        : Boolean(children);

    return (
        <div className="dashboard-card-full bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
            <h3 className="text-lg font-black text-gray-900 dark:text-white">
                {title}
            </h3>

            <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
                {subtitle}
            </p>

            {hasChildren ? (
                <div className="space-y-3">
                    {children}
                </div>
            ) : (
                <EmptyMini message={emptyMessage} />
            )}
        </div>
    );
}

function StudentInsightRow({
    index,
    name,
    helper,
    badge,
    badgeColor,
}: {
    index: number;
    name: string;
    helper: string;
    badge: string;
    badgeColor: 'green' | 'red' | 'orange';
}) {
    const badgeStyles = {
        green: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
        red: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
        orange: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
    };

    return (
        <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-gray-50 dark:bg-gray-700/60 border border-gray-100 dark:border-gray-600">
            <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gray-900 dark:bg-gray-950 text-white flex items-center justify-center font-black flex-shrink-0">
                    {index}
                </div>

                <div className="min-w-0">
                    <p className="font-black text-gray-900 dark:text-white truncate">
                        {name}
                    </p>

                    <p className="text-xs text-gray-500 dark:text-gray-400 font-bold truncate">
                        {helper}
                    </p>
                </div>
            </div>

            <span className={`px-3 py-1 rounded-full text-xs font-black border flex-shrink-0 ${badgeStyles[badgeColor]}`}>
                {badge}
            </span>
        </div>
    );
}

function EmptyChart({ message }: { message: string }) {
    return (
        <div className="h-[300px] flex items-center justify-center border-2 border-dashed border-gray-100 dark:border-gray-700 rounded-2xl">
            <div className="text-center">
                <AlertCircle className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-3" />

                <p className="font-bold text-gray-400 dark:text-gray-500">
                    {message}
                </p>
            </div>
        </div>
    );
}

function EmptyMini({ message }: { message: string }) {
    return (
        <div className="py-10 text-center border-2 border-dashed border-gray-100 dark:border-gray-700 rounded-2xl">
            <AlertCircle className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-600 mb-3" />

            <p className="font-bold text-gray-400 dark:text-gray-500">
                {message}
            </p>
        </div>
    );
}