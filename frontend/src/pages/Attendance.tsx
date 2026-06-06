import { useEffect, useMemo, useState, type ElementType } from 'react';
import {
    Calendar,
    Download,
    FileText,
    FileSpreadsheet,
    Search,
    RefreshCcw,
    Users,
    CheckCircle2,
    XCircle,
    Clock,
    AlertTriangle,
    Eye,
    Activity,
} from 'lucide-react';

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

export default function Attendance() {
    const [searchTerm, setSearchTerm] = useState('');
    const [range, setRange] = useState('week');

    const [classes, setClasses] = useState<ClassReport[]>([]);
    const [selectedClassId, setSelectedClassId] = useState<number | ''>('');
    const [classDetail, setClassDetail] = useState<ClassDetail | null>(null);

    const [loading, setLoading] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [lastUpdated, setLastUpdated] = useState('');

    const fetchJson = async (url: string) => {
        const res = await fetch(url);

        if (!res.ok) {
            throw new Error(`API error: ${res.status}`);
        }

        return await res.json();
    };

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

    const getStudentStatus = (student: ClassDetailStudent) => {
        const status = String(student.attendance_status || '').toLowerCase();

        if (status === 'present') {
            return 'Present';
        }

        if (safeNumber(student.attendance_percentage) >= 70) {
            return 'Present';
        }

        return 'Absent';
    };

    const loadClassDetail = async (classId: number) => {
        setDetailLoading(true);
        setError(null);

        try {
            const data = await fetchJson(`/api/reports/classes/${classId}`);

            if (data.error) {
                throw new Error(data.error);
            }

            setClassDetail(data);
        } catch (err) {
            console.error('Failed to load class attendance:', err);
            setError('Could not load attendance records for this class.');
            setClassDetail(null);
        } finally {
            setDetailLoading(false);
        }
    };

    const loadAttendance = async () => {
        setLoading(true);
        setError(null);

        try {
            const data = await fetchJson(`/api/reports/classes?range=${range}`);
            const reports: ClassReport[] = data.reports || [];

            setClasses(reports);

            if (reports.length === 0) {
                setSelectedClassId('');
                setClassDetail(null);
                setLastUpdated(new Date().toLocaleTimeString());
                return;
            }

            const selectedStillExists =
                selectedClassId !== '' &&
                reports.some((item) => item.class_id === Number(selectedClassId));

            const nextClassId = selectedStillExists
                ? Number(selectedClassId)
                : reports[0].class_id;

            setSelectedClassId(nextClassId);
            await loadClassDetail(nextClassId);

            setLastUpdated(new Date().toLocaleTimeString());
        } catch (err) {
            console.error('Failed to load attendance page:', err);
            setError('Could not load attendance data. Please check backend connection.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAttendance();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [range]);

    const handleClassChange = async (classId: number) => {
        setSelectedClassId(classId);
        await loadClassDetail(classId);
    };

    const records = classDetail?.students || [];

    const filteredRecords = useMemo(() => {
        const query = searchTerm.toLowerCase().trim();

        if (!query) return records;

        return records.filter((record) => {
            return (
                record.name.toLowerCase().includes(query) ||
                String(record.student_id).includes(query)
            );
        });
    }, [records, searchTerm]);

    const selectedClassSummary = useMemo(() => {
        if (!classDetail) {
            return {
                total: 0,
                present: 0,
                absent: 0,
                avgAttendance: 0,
                avgEngagement: 0,
                avgDistraction: 0,
            };
        }

        const total = classDetail.students.length;

        const present = classDetail.students.filter((student) => {
            return getStudentStatus(student) === 'Present';
        }).length;

        const absent = total - present;

        const avgAttendance = total > 0
            ? classDetail.students.reduce((sum, student) => {
                return sum + safeNumber(student.attendance_percentage);
            }, 0) / total
            : 0;

        const avgEngagement = total > 0
            ? classDetail.students.reduce((sum, student) => {
                return sum + safeNumber(student.engagement_percent);
            }, 0) / total
            : 0;

        const avgDistraction = total > 0
            ? classDetail.students.reduce((sum, student) => {
                return sum + safeNumber(student.distraction_percent);
            }, 0) / total
            : 0;

        return {
            total,
            present,
            absent,
            avgAttendance: Number(avgAttendance.toFixed(2)),
            avgEngagement: Number(avgEngagement.toFixed(2)),
            avgDistraction: Number(avgDistraction.toFixed(2)),
        };
    }, [classDetail]);

    const currentClass = useMemo(() => {
        if (selectedClassId === '') return null;

        return classes.find((item) => item.class_id === Number(selectedClassId)) || null;
    }, [classes, selectedClassId]);

    const downloadClassPdf = () => {
        if (!selectedClassId) return;

        window.open(`/api/reports/classes/${selectedClassId}/pdf`, '_blank');
    };

    const downloadCurrentClassCsv = () => {
        if (!classDetail) return;

        const headers = [
            'Student ID',
            'Student Name',
            'Status',
            'Attendance %',
            'Present Duration',
            'First In',
            'Last Out',
            'In/Out Records',
            'Phone Usage',
            'Talking',
            'Head Turn',
            'Hand Raises',
            'Engagement %',
            'Distraction %',
        ];

        const rows = classDetail.students.map((student) => {
            const firstIn = student.in_out?.[0]?.in_time || '';
            const lastOut = student.in_out?.[student.in_out.length - 1]?.out_time || '';

            return [
                student.student_id,
                student.name,
                getStudentStatus(student),
                student.attendance_percentage,
                formatDuration(student.present_duration_seconds),
                firstIn,
                lastOut,
                student.in_out?.length || 0,
                formatDuration(student.phone_usage_seconds),
                formatDuration(student.talking_seconds),
                formatDuration(student.head_turn_seconds),
                student.hand_raised_count,
                safeNumber(student.engagement_percent),
                safeNumber(student.distraction_percent),
            ];
        });

        const escapeCsv = (value: string | number) => {
            const text = String(value ?? '');
            return `"${text.replace(/"/g, '""')}"`;
        };

        const csv = [headers, ...rows]
            .map((row) => row.map(escapeCsv).join(','))
            .join('\n');

        const blob = new Blob([csv], {
            type: 'text/csv;charset=utf-8;',
        });

        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `class_${classDetail.class_id}_attendance.csv`;
        link.click();

        URL.revokeObjectURL(url);
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Present':
                return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800';
            case 'Absent':
                return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800';
            default:
                return 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600';
        }
    };

    const getAttendanceColor = (percentage: number) => {
        if (percentage >= 85) {
            return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800';
        }

        if (percentage >= 70) {
            return 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800';
        }

        if (percentage >= 50) {
            return 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800';
        }

        return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800';
    };

    return (
        <div className="space-y-6">
            {/* HEADER */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md">
                            <Calendar className="w-7 h-7" />
                        </div>

                        <div>
                            <h2 className="text-2xl font-black text-gray-900 dark:text-white">
                                Attendance Management
                            </h2>

                            <p className="text-gray-500 dark:text-gray-400 mt-1">
                                Real attendance records from saved class sessions and camera in/out timings.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={loadAttendance}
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
                            Date Range
                        </label>

                        <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-4">
                            <Calendar className="w-5 h-5 text-gray-400" />

                            <select
                                value={range}
                                onChange={(e) => setRange(e.target.value)}
                                className="w-full bg-transparent py-3 outline-none font-bold text-gray-700 dark:text-gray-100"
                            >
                                <option value="week">Last 7 Days</option>
                                <option value="month">Last 30 Days</option>
                                <option value="semester">Last 6 Months</option>
                                <option value="year">Last 12 Months</option>
                                <option value="all">All Time</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">
                            Class Session
                        </label>

                        <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-4">
                            <Activity className="w-5 h-5 text-gray-400" />

                            <select
                                value={selectedClassId}
                                onChange={(e) => handleClassChange(Number(e.target.value))}
                                disabled={classes.length === 0}
                                className="w-full bg-transparent py-3 outline-none font-bold text-gray-700 dark:text-gray-100 disabled:opacity-60"
                            >
                                {classes.length === 0 ? (
                                    <option value="">No classes found</option>
                                ) : (
                                    classes.map((item) => (
                                        <option key={item.class_id} value={item.class_id}>
                                            Class #{item.class_id} - {formatDate(item.start_time || item.date)}
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-black uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">
                            Search Student
                        </label>

                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />

                            <input
                                type="text"
                                placeholder="Search by name or ID..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-white outline-none font-bold"
                            />
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={downloadClassPdf}
                            disabled={!selectedClassId}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition disabled:opacity-50"
                        >
                            <FileText className="w-5 h-5" />
                            PDF
                        </button>

                        <button
                            type="button"
                            onClick={downloadCurrentClassCsv}
                            disabled={!classDetail}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold transition disabled:opacity-50"
                        >
                            <FileSpreadsheet className="w-5 h-5" />
                            CSV
                        </button>
                    </div>
                </div>
            </div>

            {/* SUMMARY */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                    gap: '1rem',
                }}
            >
                <SummaryCard
                    title="Total Students"
                    value={selectedClassSummary.total}
                    helper="In selected class"
                    icon={Users}
                    color="#2563eb"
                />

                <SummaryCard
                    title="Present"
                    value={selectedClassSummary.present}
                    helper={`${selectedClassSummary.avgAttendance}% avg attendance`}
                    icon={CheckCircle2}
                    color="#16a34a"
                />

                <SummaryCard
                    title="Absent"
                    value={selectedClassSummary.absent}
                    helper="Below 70% threshold"
                    icon={XCircle}
                    color="#dc2626"
                />

                <SummaryCard
                    title="Class Duration"
                    value={formatDuration(classDetail?.duration_seconds || 0)}
                    helper={currentClass ? formatDate(currentClass.start_time || currentClass.date) : getRangeLabel()}
                    icon={Clock}
                    color="#7c3aed"
                />

                <SummaryCard
                    title="Engagement"
                    value={`${selectedClassSummary.avgEngagement}%`}
                    helper="Hand raise based"
                    icon={Eye}
                    color="#0ea5e9"
                />

                <SummaryCard
                    title="Distraction"
                    value={`${selectedClassSummary.avgDistraction}%`}
                    helper="Phone + talk + head turn"
                    icon={AlertTriangle}
                    color="#f97316"
                />
            </div>

            {/* CLASS META */}
            {classDetail && (
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                        <div>
                            <h3 className="text-xl font-black text-gray-900 dark:text-white">
                                Class #{classDetail.class_id} Attendance
                            </h3>

                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                Start: {formatDate(classDetail.start_time)} {formatTime(classDetail.start_time)}
                                {' '}• End: {classDetail.end_time ? `${formatDate(classDetail.end_time)} ${formatTime(classDetail.end_time)}` : 'Not available'}
                            </p>
                        </div>

                        <div className="flex items-center gap-2 text-sm font-bold text-gray-500 dark:text-gray-400">
                            <Download className="w-4 h-4" />
                            Download selected class as PDF or CSV
                        </div>
                    </div>
                </div>
            )}

            {/* TABLE */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1100px]">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-gray-300">
                                <th className="px-6 py-4 text-left">Student</th>
                                <th className="px-6 py-4 text-center">Status</th>
                                <th className="px-6 py-4 text-center">Attendance</th>
                                <th className="px-6 py-4 text-center">Present Time</th>
                                <th className="px-6 py-4 text-center">First In</th>
                                <th className="px-6 py-4 text-center">Last Out</th>
                                <th className="px-6 py-4 text-center">In/Out</th>
                                <th className="px-6 py-4 text-center">Phone</th>
                                <th className="px-6 py-4 text-center">Talking</th>
                                <th className="px-6 py-4 text-center">Head Turn</th>
                                <th className="px-6 py-4 text-center">Hands</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                            {loading || detailLoading ? (
                                <tr>
                                    <td colSpan={11} className="px-6 py-16 text-center">
                                        <RefreshCcw className="w-9 h-9 mx-auto text-blue-500 animate-spin mb-3" />
                                        <p className="font-bold text-gray-500 dark:text-gray-400">
                                            Loading attendance records...
                                        </p>
                                    </td>
                                </tr>
                            ) : filteredRecords.length === 0 ? (
                                <tr>
                                    <td colSpan={11} className="px-6 py-16 text-center">
                                        <AlertTriangle className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                                        <p className="font-black text-gray-500 dark:text-gray-400">
                                            No attendance records found.
                                        </p>
                                        <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                                            Select another class or conduct a new class session.
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                filteredRecords.map((record) => {
                                    const status = getStudentStatus(record);
                                    const imageSrc = getImageSrc(record.image_url);
                                    const firstIn = record.in_out?.[0]?.in_time;
                                    const lastOut = record.in_out?.[record.in_out.length - 1]?.out_time;

                                    return (
                                        <tr
                                            key={record.student_id}
                                            className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                        >
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    {imageSrc ? (
                                                        <img
                                                            src={imageSrc}
                                                            alt={record.name}
                                                            className="w-11 h-11 rounded-xl object-cover border border-gray-200 dark:border-gray-600"
                                                        />
                                                    ) : (
                                                        <div className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-400 font-black">
                                                            {getInitial(record.name)}
                                                        </div>
                                                    )}

                                                    <div>
                                                        <p className="font-black text-gray-900 dark:text-white">
                                                            {record.name}
                                                        </p>

                                                        <p className="text-xs text-gray-400 dark:text-gray-500 font-bold">
                                                            ID: {record.student_id}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-6 py-4 text-center">
                                                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-black border ${getStatusColor(status)}`}>
                                                    {status}
                                                </span>
                                            </td>

                                            <td className="px-6 py-4 text-center">
                                                <span className={`inline-flex px-3 py-1 rounded-full text-xs font-black border ${getAttendanceColor(record.attendance_percentage)}`}>
                                                    {record.attendance_percentage}%
                                                </span>
                                            </td>

                                            <td className="px-6 py-4 text-center font-bold text-gray-600 dark:text-gray-300">
                                                {formatDuration(record.present_duration_seconds)}
                                            </td>

                                            <td className="px-6 py-4 text-center font-bold text-gray-600 dark:text-gray-300">
                                                {formatTime(firstIn)}
                                            </td>

                                            <td className="px-6 py-4 text-center font-bold text-gray-600 dark:text-gray-300">
                                                {formatTime(lastOut)}
                                            </td>

                                            <td className="px-6 py-4 text-center font-black text-gray-800 dark:text-white">
                                                {record.in_out?.length || 0}
                                            </td>

                                            <td className="px-6 py-4 text-center font-bold text-red-500 dark:text-red-300">
                                                {formatDuration(record.phone_usage_seconds)}
                                            </td>

                                            <td className="px-6 py-4 text-center font-bold text-gray-600 dark:text-gray-300">
                                                {formatDuration(record.talking_seconds)}
                                            </td>

                                            <td className="px-6 py-4 text-center font-bold text-gray-600 dark:text-gray-300">
                                                {formatDuration(record.head_turn_seconds)}
                                            </td>

                                            <td className="px-6 py-4 text-center font-black text-gray-900 dark:text-white">
                                                {record.hand_raised_count}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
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