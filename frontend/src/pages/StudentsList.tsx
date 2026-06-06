import { useEffect, useMemo, useState, type ElementType } from 'react';
import {
    Search,
    Filter,
    UserCircle,
    X,
    TrendingUp,
    TrendingDown,
    Calendar,
    Award,
    RefreshCcw,
    Users,
    CheckCircle2,
    AlertTriangle,
    Smartphone,
    Activity,
    FileText,
    FileSpreadsheet,
    Eye,
    Clock,
    MessageCircle,
} from 'lucide-react';

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';

interface StudentReport {
    student_id: number;
    name: string;
    image_url?: string | null;
    total_classes: number;
    present_classes: number;
    absent_classes: number;
    average_attendance: number;
    engagement_percent?: number;
    average_engagement?: number;
    distraction_percent?: number;
    present_duration_seconds: number;
    phone_usage_seconds: number;
    talking_seconds: number;
    head_turn_seconds: number;
    hand_raised_count: number;
    risk_level: string;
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
    phone_usage_seconds: number;
    talking_seconds: number;
    head_turn_seconds: number;
    hand_raised_count: number;
}

interface ClassDetailStudent {
    student_id: number;
    name: string;
    image_url?: string | null;
    attendance_status: string;
    attendance_percentage: number;
    present_duration_seconds: number;
    talking_seconds: number;
    head_turn_seconds: number;
    phone_usage_seconds: number;
    hand_raised_count: number;
    engagement_percent?: number;
    distraction_percent?: number;
    in_out: {
        in_time: string;
        out_time: string;
        duration_seconds: number;
    }[];
}

interface ClassDetail {
    class_id: number;
    date: string;
    start_time: string;
    end_time: string | null;
    duration_seconds: number;
    students: ClassDetailStudent[];
}

interface StudentClassHistory {
    class_id: number;
    date: string;
    start_time: string;
    status: string;
    attendance_percentage: number;
    present_duration_seconds: number;
    phone_usage_seconds: number;
    talking_seconds: number;
    head_turn_seconds: number;
    hand_raised_count: number;
    engagement_percent: number;
    distraction_percent: number;
}

export default function StudentsList() {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterBy, setFilterBy] = useState('all');
    const [range, setRange] = useState('month');

    const [students, setStudents] = useState<StudentReport[]>([]);
    const [classReports, setClassReports] = useState<ClassReport[]>([]);

    const [selectedStudent, setSelectedStudent] = useState<StudentReport | null>(null);
    const [studentHistory, setStudentHistory] = useState<StudentClassHistory[]>([]);
    const [showModal, setShowModal] = useState(false);

    const [loading, setLoading] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [lastUpdated, setLastUpdated] = useState('');

    const safeNumber = (value: number | undefined | null) => {
        if (value === undefined || value === null || Number.isNaN(Number(value))) {
            return 0;
        }

        return Number(value);
    };

    const getEngagement = (student: StudentReport) => {
        return safeNumber(student.engagement_percent ?? student.average_engagement);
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

    const parseDate = (value?: string | null) => {
        if (!value) return null;

        const fixed = value.includes('T') ? value : value.replace(' ', 'T');
        const date = new Date(fixed);

        if (Number.isNaN(date.getTime())) {
            return null;
        }

        return date;
    };

    const formatDate = (value?: string | null) => {
        const date = parseDate(value);

        if (!date) return value || '-';

        return date.toLocaleDateString([], {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
        });
    };

    const formatTime = (value?: string | null) => {
        const date = parseDate(value);

        if (!date) return '-';

        return date.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
        });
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

    const getImageSrc = (imageUrl?: string | null) => {
        if (!imageUrl) return null;

        if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
            return imageUrl;
        }

        if (imageUrl.startsWith('/api/')) {
            return imageUrl;
        }

        if (imageUrl.startsWith('/static/')) {
            return `/api${imageUrl}`;
        }

        return imageUrl;
    };

    const getInitial = (name: string) => {
        return name?.trim()?.charAt(0)?.toUpperCase() || '?';
    };

    const fetchJson = async (url: string) => {
        const res = await fetch(url);

        if (!res.ok) {
            throw new Error(`API error: ${res.status}`);
        }

        return await res.json();
    };

    const loadStudents = async () => {
        setLoading(true);
        setError(null);

        try {
            const query = `range=${range}`;

            const [studentsData, classesData] = await Promise.all([
                fetchJson(`/api/reports/students?${query}`),
                fetchJson(`/api/reports/classes?${query}`),
            ]);

            setStudents(studentsData.reports || []);
            setClassReports(classesData.reports || []);
            setLastUpdated(new Date().toLocaleTimeString());
        } catch (err) {
            console.error('Failed to load students:', err);
            setError('Could not load students from reports. Please check backend connection.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadStudents();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [range]);

    const filteredStudents = useMemo(() => {
        const query = searchTerm.toLowerCase().trim();

        return students.filter((student) => {
            const matchesSearch =
                !query ||
                student.name.toLowerCase().includes(query) ||
                String(student.student_id).includes(query);

            const attendance = safeNumber(student.average_attendance);
            const engagement = getEngagement(student);
            const distraction = safeNumber(student.distraction_percent);

            let matchesFilter = true;

            if (filterBy === 'high-attendance') {
                matchesFilter = attendance >= 85;
            }

            if (filterBy === 'low-attendance') {
                matchesFilter = attendance < 70;
            }

            if (filterBy === 'high-engagement') {
                matchesFilter = engagement >= 70;
            }

            if (filterBy === 'low-engagement') {
                matchesFilter = engagement < 40;
            }

            if (filterBy === 'high-distraction') {
                matchesFilter = distraction >= 40;
            }

            if (filterBy === 'phone-usage') {
                matchesFilter = safeNumber(student.phone_usage_seconds) > 0;
            }

            if (filterBy === 'high-risk') {
                matchesFilter = student.risk_level === 'High';
            }

            return matchesSearch && matchesFilter;
        });
    }, [students, searchTerm, filterBy]);

    const summary = useMemo(() => {
        const total = students.length;

        const avgAttendance = total > 0
            ? students.reduce((sum, student) => sum + safeNumber(student.average_attendance), 0) / total
            : 0;

        const avgEngagement = total > 0
            ? students.reduce((sum, student) => sum + getEngagement(student), 0) / total
            : 0;

        const avgDistraction = total > 0
            ? students.reduce((sum, student) => sum + safeNumber(student.distraction_percent), 0) / total
            : 0;

        const highRisk = students.filter((student) => student.risk_level === 'High').length;
        const lowAttendance = students.filter((student) => safeNumber(student.average_attendance) < 70).length;
        const phoneUsers = students.filter((student) => safeNumber(student.phone_usage_seconds) > 0).length;

        return {
            total,
            avgAttendance: Number(avgAttendance.toFixed(2)),
            avgEngagement: Number(avgEngagement.toFixed(2)),
            avgDistraction: Number(avgDistraction.toFixed(2)),
            highRisk,
            lowAttendance,
            phoneUsers,
        };
    }, [students]);

    const loadStudentHistory = async (student: StudentReport) => {
        setHistoryLoading(true);

        try {
            const recentClasses = classReports.slice(0, 10);

            const details: ClassDetail[] = await Promise.all(
                recentClasses.map(async (classItem) => {
                    return await fetchJson(`/api/reports/classes/${classItem.class_id}`);
                })
            );

            const history: StudentClassHistory[] = [];

            details.forEach((classDetail) => {
                const found = classDetail.students.find((item) => {
                    return item.student_id === student.student_id;
                });

                if (!found) return;

                history.push({
                    class_id: classDetail.class_id,
                    date: classDetail.date,
                    start_time: classDetail.start_time,
                    status: found.attendance_status,
                    attendance_percentage: safeNumber(found.attendance_percentage),
                    present_duration_seconds: safeNumber(found.present_duration_seconds),
                    phone_usage_seconds: safeNumber(found.phone_usage_seconds),
                    talking_seconds: safeNumber(found.talking_seconds),
                    head_turn_seconds: safeNumber(found.head_turn_seconds),
                    hand_raised_count: safeNumber(found.hand_raised_count),
                    engagement_percent: safeNumber(found.engagement_percent),
                    distraction_percent: safeNumber(found.distraction_percent),
                });
            });

            setStudentHistory(history);
        } catch (err) {
            console.error('Failed to load student history:', err);
            setStudentHistory([]);
        } finally {
            setHistoryLoading(false);
        }
    };

    const handleViewDetails = async (student: StudentReport) => {
        setSelectedStudent(student);
        setShowModal(true);
        await loadStudentHistory(student);
    };

    const closeModal = () => {
        setShowModal(false);
        setSelectedStudent(null);
        setStudentHistory([]);
    };

    const getScoreColor = (score: number) => {
        if (score >= 85) return 'text-green-600 dark:text-green-400';
        if (score >= 70) return 'text-blue-600 dark:text-blue-400';
        if (score >= 40) return 'text-yellow-600 dark:text-yellow-400';
        return 'text-red-600 dark:text-red-400';
    };

    const getScoreBg = (score: number) => {
        if (score >= 85) return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800';
        if (score >= 70) return 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800';
        if (score >= 40) return 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800';
        return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800';
    };

    const getRiskBadge = (risk: string) => {
        if (risk === 'High') {
            return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800';
        }

        if (risk === 'Medium') {
            return 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800';
        }

        return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800';
    };

    const downloadAllStudentsPdf = () => {
        window.open(`/api/reports/export/pdf?type=students&range=${range}`, '_blank');
    };

    const downloadAllStudentsCsv = () => {
        window.open(`/api/reports/export/csv?type=students&range=${range}`, '_blank');
    };

    const downloadSingleStudentCsv = (student: StudentReport) => {
        const headers = [
            'Student ID',
            'Name',
            'Total Classes',
            'Present Classes',
            'Absent Classes',
            'Average Attendance',
            'Engagement',
            'Distraction',
            'Present Duration',
            'Phone Usage',
            'Talking',
            'Head Turn',
            'Hand Raises',
            'Risk Level',
        ];

        const row = [
            student.student_id,
            student.name,
            student.total_classes,
            student.present_classes,
            student.absent_classes,
            student.average_attendance,
            getEngagement(student),
            safeNumber(student.distraction_percent),
            formatDuration(student.present_duration_seconds),
            formatDuration(student.phone_usage_seconds),
            formatDuration(student.talking_seconds),
            formatDuration(student.head_turn_seconds),
            student.hand_raised_count,
            student.risk_level,
        ];

        const escapeCsv = (value: string | number) => {
            const text = String(value ?? '');
            return `"${text.replace(/"/g, '""')}"`;
        };

        const csv = [headers, row]
            .map((csvRow) => csvRow.map(escapeCsv).join(','))
            .join('\n');

        const blob = new Blob([csv], {
            type: 'text/csv;charset=utf-8;',
        });

        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `${student.name.replace(/\s+/g, '_')}_student_report.csv`;
        link.click();

        URL.revokeObjectURL(url);
    };

    const engagementTrend = useMemo(() => {
        return studentHistory
            .slice()
            .reverse()
            .map((item) => ({
                className: `C${item.class_id}`,
                engagement: item.engagement_percent,
                distraction: item.distraction_percent,
                attendance: item.attendance_percentage,
            }));
    }, [studentHistory]);

    return (
        <div className="space-y-6">
            {/* HEADER */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md">
                            <Users className="w-7 h-7" />
                        </div>

                        <div>
                            <h2 className="text-2xl font-black text-gray-900 dark:text-white">
                                Students List
                            </h2>

                            <p className="text-gray-500 dark:text-gray-400 mt-1">
                                Actual students from known faces and saved class reports.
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
                            type="button"
                            onClick={loadStudents}
                            disabled={loading}
                            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-gray-900 hover:bg-black text-white font-bold transition disabled:opacity-60"
                        >
                            <RefreshCcw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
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

            {/* SUMMARY */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '1rem',
                }}
            >
                <SummaryCard title="Total Students" value={summary.total} helper={getRangeLabel()} icon={Users} color="#2563eb" />
                <SummaryCard title="Avg Attendance" value={`${summary.avgAttendance}%`} helper="Across selected range" icon={CheckCircle2} color="#16a34a" />
                <SummaryCard title="Avg Engagement" value={`${summary.avgEngagement}%`} helper="Hand raise based" icon={Award} color="#7c3aed" />
                <SummaryCard title="Avg Distraction" value={`${summary.avgDistraction}%`} helper="Phone + talking + head turn" icon={AlertTriangle} color="#f97316" />
                <SummaryCard title="High Risk" value={summary.highRisk} helper="Students needing attention" icon={TrendingDown} color="#dc2626" />
                <SummaryCard title="Phone Users" value={summary.phoneUsers} helper="Students with phone usage" icon={Smartphone} color="#0ea5e9" />
            </div>

            {/* CONTROLS */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                        gap: '1rem',
                        alignItems: 'end',
                    }}
                >
                    <div>
                        <label className="block text-xs font-black uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">
                            Search Student
                        </label>

                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />

                            <input
                                type="text"
                                placeholder="Search by name or student ID..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-white outline-none font-bold"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">
                            Filter
                        </label>

                        <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-4">
                            <Filter className="w-5 h-5 text-gray-400" />

                            <select
                                value={filterBy}
                                onChange={(e) => setFilterBy(e.target.value)}
                                className="w-full bg-transparent py-3 outline-none font-bold text-gray-700 dark:text-gray-100"
                            >
                                <option value="all">All Students</option>
                                <option value="high-attendance">High Attendance ({'>'}=85%)</option>
                                <option value="low-attendance">Low Attendance ({'<'}70%)</option>
                                <option value="high-engagement">High Engagement ({'>'}=70%)</option>
                                <option value="low-engagement">Low Engagement ({'<'}40%)</option>
                                <option value="high-distraction">High Distraction ({'>'}=40%)</option>
                                <option value="phone-usage">Phone Usage Detected</option>
                                <option value="high-risk">High Risk</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={downloadAllStudentsPdf}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition"
                        >
                            <FileText className="w-5 h-5" />
                            PDF
                        </button>

                        <button
                            type="button"
                            onClick={downloadAllStudentsCsv}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold transition"
                        >
                            <FileSpreadsheet className="w-5 h-5" />
                            CSV
                        </button>
                    </div>
                </div>
            </div>

            {/* STUDENT CARDS */}
            {loading ? (
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-16 text-center border border-gray-100 dark:border-gray-700">
                    <RefreshCcw className="w-10 h-10 mx-auto text-blue-500 animate-spin mb-4" />
                    <p className="font-bold text-gray-500 dark:text-gray-400">
                        Loading students...
                    </p>
                </div>
            ) : filteredStudents.length === 0 ? (
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-16 text-center border border-gray-100 dark:border-gray-700">
                    <AlertTriangle className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                    <p className="font-black text-gray-500 dark:text-gray-400">
                        No students found.
                    </p>
                    <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                        Try another filter or run a class session first.
                    </p>
                </div>
            ) : (
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                        gap: '1rem',
                    }}
                >
                    {filteredStudents.map((student) => (
                        <StudentCard
                            key={student.student_id}
                            student={student}
                            imageSrc={getImageSrc(student.image_url)}
                            getInitial={getInitial}
                            getEngagement={getEngagement}
                            getScoreBg={getScoreBg}
                            getScoreColor={getScoreColor}
                            getRiskBadge={getRiskBadge}
                            onView={() => handleViewDetails(student)}
                        />
                    ))}
                </div>
            )}

            {/* TABLE VIEW */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div>
                        <h3 className="text-xl font-black text-gray-900 dark:text-white">
                            Student Records
                        </h3>

                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {filteredStudents.length} student(s) shown
                        </p>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1050px]">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-gray-300">
                                <th className="px-6 py-4 text-left">Student</th>
                                <th className="px-6 py-4 text-center">Classes</th>
                                <th className="px-6 py-4 text-center">Attendance</th>
                                <th className="px-6 py-4 text-center">Engagement</th>
                                <th className="px-6 py-4 text-center">Distraction</th>
                                <th className="px-6 py-4 text-center">Phone</th>
                                <th className="px-6 py-4 text-center">Hands</th>
                                <th className="px-6 py-4 text-center">Risk</th>
                                <th className="px-6 py-4 text-center">Action</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {filteredStudents.map((student) => {
                                const engagement = getEngagement(student);
                                const imageSrc = getImageSrc(student.image_url);

                                return (
                                    <tr
                                        key={student.student_id}
                                        className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                    >
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                {imageSrc ? (
                                                    <img
                                                        src={imageSrc}
                                                        alt={student.name}
                                                        className="w-11 h-11 rounded-xl object-cover border border-gray-200 dark:border-gray-600"
                                                    />
                                                ) : (
                                                    <div className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-400 font-black">
                                                        {getInitial(student.name)}
                                                    </div>
                                                )}

                                                <div>
                                                    <p className="font-black text-gray-900 dark:text-white">
                                                        {student.name}
                                                    </p>

                                                    <p className="text-xs text-gray-400 dark:text-gray-500 font-bold">
                                                        ID: {student.student_id}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-6 py-4 text-center font-bold text-gray-700 dark:text-gray-300">
                                            {student.present_classes}/{student.total_classes}
                                        </td>

                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex px-3 py-1 rounded-full text-xs font-black border ${getScoreBg(student.average_attendance)}`}>
                                                {student.average_attendance}%
                                            </span>
                                        </td>

                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex px-3 py-1 rounded-full text-xs font-black border ${getScoreBg(engagement)}`}>
                                                {engagement}%
                                            </span>
                                        </td>

                                        <td className="px-6 py-4 text-center font-bold text-orange-500 dark:text-orange-300">
                                            {safeNumber(student.distraction_percent)}%
                                        </td>

                                        <td className="px-6 py-4 text-center font-bold text-red-500 dark:text-red-300">
                                            {formatDuration(student.phone_usage_seconds)}
                                        </td>

                                        <td className="px-6 py-4 text-center font-black text-gray-900 dark:text-white">
                                            {student.hand_raised_count}
                                        </td>

                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex px-3 py-1 rounded-full text-xs font-black border ${getRiskBadge(student.risk_level)}`}>
                                                {student.risk_level}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4 text-center">
                                            <button
                                                type="button"
                                                onClick={() => handleViewDetails(student)}
                                                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition"
                                            >
                                                <Eye className="w-4 h-4" />
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* STUDENT DETAILS MODAL */}
            {showModal && selectedStudent && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto border border-gray-100 dark:border-gray-700 shadow-2xl">
                        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 p-6 flex items-center justify-between gap-4 z-10">
                            <div className="flex items-center gap-4">
                                {getImageSrc(selectedStudent.image_url) ? (
                                    <img
                                        src={getImageSrc(selectedStudent.image_url) || ''}
                                        alt={selectedStudent.name}
                                        className="w-16 h-16 rounded-2xl object-cover border border-gray-200 dark:border-gray-600"
                                    />
                                ) : (
                                    <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-400 font-black text-xl">
                                        {getInitial(selectedStudent.name)}
                                    </div>
                                )}

                                <div>
                                    <h3 className="text-2xl font-black text-gray-900 dark:text-white">
                                        {selectedStudent.name}
                                    </h3>

                                    <p className="text-gray-500 dark:text-gray-400">
                                        Student ID: {selectedStudent.student_id}
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={closeModal}
                                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                <X className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                            </button>
                        </div>

                        <div className="p-6 space-y-6">
                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                                    gap: '1rem',
                                }}
                            >
                                <ModalStat
                                    title="Attendance"
                                    value={`${selectedStudent.average_attendance}%`}
                                    helper={`${selectedStudent.present_classes}/${selectedStudent.total_classes} classes`}
                                    icon={Calendar}
                                    color="#2563eb"
                                />

                                <ModalStat
                                    title="Engagement"
                                    value={`${getEngagement(selectedStudent)}%`}
                                    helper={`${selectedStudent.hand_raised_count} hand raises`}
                                    icon={Award}
                                    color="#7c3aed"
                                />

                                <ModalStat
                                    title="Distraction"
                                    value={`${safeNumber(selectedStudent.distraction_percent)}%`}
                                    helper="Phone + talk + head turn"
                                    icon={AlertTriangle}
                                    color="#f97316"
                                />

                                <ModalStat
                                    title="Phone Usage"
                                    value={formatDuration(selectedStudent.phone_usage_seconds)}
                                    helper="Total detected"
                                    icon={Smartphone}
                                    color="#dc2626"
                                />

                                <ModalStat
                                    title="Talking"
                                    value={formatDuration(selectedStudent.talking_seconds)}
                                    helper="Total talking time"
                                    icon={Activity}
                                    color="#0ea5e9"
                                />

                                <ModalStat
                                    title="Risk Level"
                                    value={selectedStudent.risk_level}
                                    helper="Based on attendance/distraction"
                                    icon={TrendingDown}
                                    color="#111827"
                                />
                            </div>

                            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-2xl p-6">
                                <div className="flex items-center justify-between gap-3 mb-4">
                                    <div>
                                        <h4 className="text-lg font-black text-gray-900 dark:text-white">
                                            Student Class Trend
                                        </h4>

                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            Recent class attendance, engagement, and distraction.
                                        </p>
                                    </div>

                                    {historyLoading && (
                                        <RefreshCcw className="w-5 h-5 text-blue-500 animate-spin" />
                                    )}
                                </div>

                                {engagementTrend.length === 0 ? (
                                    <div className="h-[220px] flex items-center justify-center border-2 border-dashed border-gray-200 dark:border-gray-600 rounded-xl">
                                        <p className="font-bold text-gray-400">
                                            No class history available.
                                        </p>
                                    </div>
                                ) : (
                                    <ResponsiveContainer width="100%" height={260}>
                                        <LineChart data={engagementTrend}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#9CA3AF" opacity={0.25} />
                                            <XAxis dataKey="className" stroke="#6B7280" />
                                            <YAxis stroke="#6B7280" />
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: '#111827',
                                                    border: 'none',
                                                    borderRadius: '12px',
                                                    color: '#fff',
                                                }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="attendance"
                                                name="Attendance %"
                                                stroke="#16A34A"
                                                strokeWidth={3}
                                                dot={{ fill: '#16A34A' }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="engagement"
                                                name="Engagement %"
                                                stroke="#7C3AED"
                                                strokeWidth={3}
                                                dot={{ fill: '#7C3AED' }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="distraction"
                                                name="Distraction %"
                                                stroke="#F97316"
                                                strokeWidth={3}
                                                dot={{ fill: '#F97316' }}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                )}
                            </div>

                            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-2xl p-6">
                                <h4 className="text-lg font-black text-gray-900 dark:text-white mb-4">
                                    Recent Class Attendance
                                </h4>

                                {historyLoading ? (
                                    <div className="py-10 text-center">
                                        <RefreshCcw className="w-8 h-8 mx-auto text-blue-500 animate-spin mb-3" />
                                        <p className="font-bold text-gray-400">
                                            Loading history...
                                        </p>
                                    </div>
                                ) : studentHistory.length === 0 ? (
                                    <p className="font-bold text-gray-400">
                                        No recent class records found for this student.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {studentHistory.map((record) => (
                                            <div
                                                key={record.class_id}
                                                className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
                                            >
                                                <div>
                                                    <p className="font-black text-gray-900 dark:text-white">
                                                        Class #{record.class_id}
                                                    </p>

                                                    <p className="text-xs text-gray-500 dark:text-gray-400 font-bold">
                                                        {formatDate(record.start_time || record.date)} • Attendance {record.attendance_percentage}%
                                                    </p>
                                                </div>

                                                <div className="flex flex-wrap gap-2">
                                                    <Badge label={record.status} tone={record.status === 'present' ? 'green' : 'red'} />
                                                    <Badge label={`Present ${formatDuration(record.present_duration_seconds)}`} tone="blue" />
                                                    <Badge label={`Phone ${formatDuration(record.phone_usage_seconds)}`} tone="red" />
                                                    <Badge label={`Hands ${record.hand_raised_count}`} tone="purple" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col md:flex-row gap-3">
                                <button
                                    type="button"
                                    onClick={() => window.open(`/api/reports/export/pdf?type=students&range=${range}`, '_blank')}
                                    className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition font-bold"
                                >
                                    Download Full Student PDF Report
                                </button>

                                <button
                                    type="button"
                                    onClick={() => downloadSingleStudentCsv(selectedStudent)}
                                    className="flex-1 px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition font-bold"
                                >
                                    Download This Student CSV
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function StudentCard({
    student,
    imageSrc,
    getInitial,
    getEngagement,
    getScoreBg,
    getScoreColor,
    getRiskBadge,
    onView,
}: {
    student: StudentReport;
    imageSrc: string | null;
    getInitial: (name: string) => string;
    getEngagement: (student: StudentReport) => number;
    getScoreBg: (score: number) => string;
    getScoreColor: (score: number) => string;
    getRiskBadge: (risk: string) => string;
    onView: () => void;
}) {
    const engagement = getEngagement(student);

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-4 mb-5">
                {imageSrc ? (
                    <img
                        src={imageSrc}
                        alt={student.name}
                        className="w-16 h-16 rounded-2xl object-cover border border-gray-200 dark:border-gray-600"
                    />
                ) : (
                    <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-400 font-black text-xl">
                        {getInitial(student.name)}
                    </div>
                )}

                <div className="flex-1 min-w-0">
                    <h4 className="font-black text-gray-900 dark:text-white truncate">
                        {student.name}
                    </h4>

                    <p className="text-gray-500 dark:text-gray-400 text-sm font-bold">
                        ID: {student.student_id}
                    </p>

                    <span className={`inline-flex mt-2 px-3 py-1 rounded-full text-xs font-black border ${getRiskBadge(student.risk_level)}`}>
                        {student.risk_level}
                    </span>
                </div>
            </div>

            <div className="space-y-4">
                <ProgressRow
                    label="Attendance"
                    value={student.average_attendance}
                    getScoreColor={getScoreColor}
                />

                <ProgressRow
                    label="Engagement"
                    value={engagement}
                    getScoreColor={getScoreColor}
                />

                <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-400 text-sm font-bold">
                        Distraction
                    </span>

                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${getScoreBg(100 - (student.distraction_percent || 0))}`}>
                        {student.distraction_percent || 0}%
                    </span>
                </div>
            </div>

            <button
                className="w-full mt-5 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-bold"
                onClick={onView}
            >
                View Details
            </button>
        </div>
    );
}

function ProgressRow({
    label,
    value,
    getScoreColor,
}: {
    label: string;
    value: number;
    getScoreColor: (score: number) => string;
}) {
    return (
        <div>
            <div className="flex items-center justify-between mb-2">
                <span className="text-gray-600 dark:text-gray-400 text-sm font-bold">
                    {label}
                </span>

                <span className={`text-sm font-black ${getScoreColor(value)}`}>
                    {value}%
                </span>
            </div>

            <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
                />
            </div>
        </div>
    );
}

function SummaryCard({
    title,
    value,
    helper,
    icon: Icon,
    color,
}: {
    title: string;
    value: string | number;
    helper: string;
    icon: ElementType;
    color: string;
}) {
    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-start justify-between gap-4">
                <div>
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
                    style={{ backgroundColor: color }}
                >
                    <Icon className="w-6 h-6" />
                </div>
            </div>
        </div>
    );
}

function ModalStat({
    title,
    value,
    helper,
    icon: Icon,
    color,
}: {
    title: string;
    value: string | number;
    helper: string;
    icon: ElementType;
    color: string;
}) {
    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3 mb-3">
                <div
                    className="w-10 h-10 rounded-xl text-white flex items-center justify-center"
                    style={{ backgroundColor: color }}
                >
                    <Icon className="w-5 h-5" />
                </div>

                <p className="text-sm font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest">
                    {title}
                </p>
            </div>

            <p className="text-2xl font-black text-gray-900 dark:text-white">
                {value}
            </p>

            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {helper}
            </p>
        </div>
    );
}

function Badge({
    label,
    tone,
}: {
    label: string;
    tone: 'green' | 'red' | 'blue' | 'purple';
}) {
    const tones = {
        green: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800',
        red: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800',
        blue: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800',
        purple: 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800',
    };

    return (
        <span className={`px-3 py-1 rounded-full text-xs font-black border ${tones[tone]}`}>
            {label}
        </span>
    );
}