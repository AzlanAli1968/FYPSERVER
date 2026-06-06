import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
    FileText,
    FileSpreadsheet,
    Calendar,
    Filter,
    Users,
    Smartphone,
    BarChart3,
    Search,
    Download,
    Eye,
    GraduationCap,
    AlertTriangle,
    TrendingUp,
    CheckCircle2,
    XCircle,
    RefreshCcw,
    Activity,
} from 'lucide-react';

type ReportTab = 'classes' | 'students' | 'phone';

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

    // New backend fields
    engagement_percent?: number;
    distraction_percent?: number;

    // Old fallback field if backend still returns this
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

    // New backend fields
    engagement_percent?: number;
    distraction_percent?: number;

    // Old fallback field if backend still returns this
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

    // New backend fields
    engagement_percent?: number;
    distraction_percent?: number;

    // Old fallback field if backend still returns this
    engagement_score?: number;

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

export default function Reports() {
    const [activeTab, setActiveTab] = useState<ReportTab>('classes');
    const [dateRange, setDateRange] = useState('month');
    const [searchQuery, setSearchQuery] = useState('');

    const [summary, setSummary] = useState<SummaryData | null>(null);
    const [classReports, setClassReports] = useState<ClassReport[]>([]);
    const [studentReports, setStudentReports] = useState<StudentReport[]>([]);
    const [phoneReports, setPhoneReports] = useState<PhoneReport[]>([]);

    const [selectedClass, setSelectedClass] = useState<ClassDetail | null>(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [lastUpdated, setLastUpdated] = useState<string>('');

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

    const getClassEngagement = (report: ClassReport) => {
        return safeNumber(report.engagement_percent ?? report.average_engagement);
    };

    const getStudentEngagement = (student: StudentReport) => {
        return safeNumber(student.engagement_percent ?? student.average_engagement);
    };

    const getDetailEngagement = (student: ClassDetailStudent) => {
        return safeNumber(student.engagement_percent ?? student.engagement_score);
    };

    const getRangeLabel = () => {
        switch (dateRange) {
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

    const buildQuery = () => {
        return `range=${dateRange}`;
    };

    const fetchJson = async (url: string) => {
        const res = await fetch(url);

        if (!res.ok) {
            throw new Error(`API error: ${res.status}`);
        }

        return await res.json();
    };

    const loadReports = async () => {
        setLoading(true);
        setError(null);

        try {
            const query = buildQuery();

            const [
                summaryData,
                classesData,
                studentsData,
                phoneData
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
            console.error('Failed to load reports:', err);
            setError('Could not load reports. Please check backend connection.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadReports();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dateRange]);

    const openClassDetail = async (classId: number) => {
        try {
            setLoading(true);
            setError(null);

            const data = await fetchJson(`/api/reports/classes/${classId}`);

            if (data.error) {
                throw new Error(data.error);
            }

            setSelectedClass(data);
        } catch (err) {
            console.error('Failed to load class detail:', err);
            setError('Could not load class detail.');
        } finally {
            setLoading(false);
        }
    };

    const downloadCsv = (type: ReportTab) => {
        window.open(
            `/api/reports/export/csv?type=${type}&range=${dateRange}`,
            '_blank'
        );
    };

    const downloadPdf = (type: ReportTab) => {
        window.open(
            `/api/reports/export/pdf?type=${type}&range=${dateRange}`,
            '_blank'
        );
    };

    const downloadClassPdf = (classId: number) => {
        window.open(
            `/api/reports/classes/${classId}/pdf`,
            '_blank'
        );
    };

    const printPage = () => {
        window.print();
    };

    const filteredClassReports = useMemo(() => {
        const query = searchQuery.toLowerCase().trim();

        if (!query) return classReports;

        return classReports.filter((item) => {
            return (
                String(item.class_id).includes(query) ||
                String(item.date || '').toLowerCase().includes(query) ||
                String(item.start_time || '').toLowerCase().includes(query)
            );
        });
    }, [classReports, searchQuery]);

    const filteredStudentReports = useMemo(() => {
        const query = searchQuery.toLowerCase().trim();

        if (!query) return studentReports;

        return studentReports.filter((item) => {
            return (
                item.name.toLowerCase().includes(query) ||
                String(item.student_id).includes(query)
            );
        });
    }, [studentReports, searchQuery]);

    const filteredPhoneReports = useMemo(() => {
        const query = searchQuery.toLowerCase().trim();

        if (!query) return phoneReports;

        return phoneReports.filter((item) => {
            return (
                item.name.toLowerCase().includes(query) ||
                String(item.student_id).includes(query)
            );
        });
    }, [phoneReports, searchQuery]);

    const getAttendanceBadge = (percentage: number) => {
        if (percentage >= 85) {
            return 'bg-green-100 text-green-700 border-green-200';
        }

        if (percentage >= 70) {
            return 'bg-blue-100 text-blue-700 border-blue-200';
        }

        if (percentage >= 50) {
            return 'bg-orange-100 text-orange-700 border-orange-200';
        }

        return 'bg-red-100 text-red-700 border-red-200';
    };

    const getEngagementBadge = (percentage: number) => {
        if (percentage >= 70) {
            return 'bg-green-100 text-green-700 border-green-200';
        }

        if (percentage >= 40) {
            return 'bg-blue-100 text-blue-700 border-blue-200';
        }

        if (percentage > 0) {
            return 'bg-orange-100 text-orange-700 border-orange-200';
        }

        return 'bg-gray-100 text-gray-600 border-gray-200';
    };

    const getDistractionBadge = (percentage: number) => {
        if (percentage >= 40) {
            return 'bg-red-100 text-red-700 border-red-200';
        }

        if (percentage >= 20) {
            return 'bg-orange-100 text-orange-700 border-orange-200';
        }

        if (percentage > 0) {
            return 'bg-yellow-100 text-yellow-700 border-yellow-200';
        }

        return 'bg-green-100 text-green-700 border-green-200';
    };

    const getRiskBadge = (risk: string) => {
        if (risk === 'High') {
            return 'bg-red-100 text-red-700 border-red-200';
        }

        if (risk === 'Medium') {
            return 'bg-orange-100 text-orange-700 border-orange-200';
        }

        return 'bg-green-100 text-green-700 border-green-200';
    };

    const getPhoneBadge = (seconds: number) => {
        if (seconds >= 300) {
            return 'bg-red-100 text-red-700 border-red-200';
        }

        if (seconds >= 120) {
            return 'bg-orange-100 text-orange-700 border-orange-200';
        }

        return 'bg-gray-100 text-gray-600 border-gray-200';
    };

    return (
        <div className="space-y-6 max-w-7xl mx-auto p-4 print:p-0">
      {/* CLEAN HEADER */}
<div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 print:hidden">
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="flex items-center gap-4">
            <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-md"
                style={{ backgroundColor: '#2563eb' }}
            >
                <BarChart3 className="w-6 h-6" />
            </div>

            <div>
                <h1 className="text-2xl font-black text-gray-900">
                    Reports Dashboard
                </h1>

                <p className="text-sm text-gray-500 font-medium mt-1">
                    Attendance, engagement, distraction, and phone usage reports.
                </p>
            </div>
        </div>

        <div className="flex flex-wrap gap-3">
            <button
                type="button"
                onClick={loadReports}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl font-bold transition disabled:opacity-60"
                style={{
                    backgroundColor: '#f3f4f6',
                    color: '#374151',
                    border: '1px solid #e5e7eb',
                }}
            >
                <RefreshCcw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
            </button>

            <button
                type="button"
                onClick={printPage}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl font-bold transition"
                style={{
                    backgroundColor: '#111827',
                    color: '#ffffff',
                    border: '1px solid #111827',
                }}
            >
                <FileText className="w-5 h-5" />
                <span>Print Page</span>
            </button>
        </div>
    </div>
</div>

{/* CLEAN FILTERS */}
<div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 print:hidden">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
            <label className="block text-xs font-black uppercase tracking-widest text-gray-400 mb-2">
                Date Range
            </label>

            <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl px-4">
                <Calendar className="w-5 h-5 text-gray-400" />

                <select
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value)}
                    className="w-full bg-transparent py-3 outline-none font-bold text-gray-700"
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
            <label className="block text-xs font-black uppercase tracking-widest text-gray-400 mb-2">
                Report Type
            </label>

            <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl px-4">
                <Filter className="w-5 h-5 text-gray-400" />

                <select
                    value={activeTab}
                    onChange={(e) => setActiveTab(e.target.value as ReportTab)}
                    className="w-full bg-transparent py-3 outline-none font-bold text-gray-700"
                >
                    <option value="classes">Reports by Classes</option>
                    <option value="students">Reports by Students</option>
                    <option value="phone">Phone Usage Reports</option>
                </select>
            </div>
        </div>

        <div>
            <label className="block text-xs font-black uppercase tracking-widest text-gray-400 mb-2">
                Search
            </label>

            <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl px-4">
                <Search className="w-5 h-5 text-gray-400" />

                <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search class or student..."
                    className="w-full bg-transparent py-3 outline-none font-bold text-gray-700 placeholder:text-gray-400"
                />
            </div>
        </div>
    </div>
</div>

{/* ERROR */}
{error && (
    <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 font-bold">
        {error}
    </div>
)}

{/* CLEAN MAIN SUMMARY CARDS */}
            <div className="reports-stat-card bg-white border border-gray-200 rounded-2xl shadow-sm p-5 dark:bg-gray-800 dark:border-gray-700">
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
            <div>
                <p className="text-xs font-black uppercase tracking-widest text-gray-400">
                    Total Students
                </p>

                <h3 className="text-3xl font-black text-gray-900 mt-2">
                    {summary?.total_students || 0}
                </h3>
            </div>

            <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white"
                style={{ backgroundColor: '#2563eb' }}
            >
                <Users className="w-6 h-6" />
            </div>
        </div>

        <p className="text-sm text-gray-500 font-medium">
            Registered students
        </p>
    </div>

    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
            <div>
                <p className="text-xs font-black uppercase tracking-widest text-gray-400">
                    Classes Conducted
                </p>

                <h3 className="text-3xl font-black text-gray-900 mt-2">
                    {summary?.total_classes || 0}
                </h3>
            </div>

            <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white"
                style={{ backgroundColor: '#7c3aed' }}
            >
                <GraduationCap className="w-6 h-6" />
            </div>
        </div>

        <p className="text-sm text-gray-500 font-medium">
            {getRangeLabel()}
        </p>
    </div>

    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
            <div>
                <p className="text-xs font-black uppercase tracking-widest text-gray-400">
                    Avg Attendance
                </p>

                <h3 className="text-3xl font-black text-gray-900 mt-2">
                    {summary?.average_attendance || 0}%
                </h3>
            </div>

            <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white"
                style={{ backgroundColor: '#16a34a' }}
            >
                <CheckCircle2 className="w-6 h-6" />
            </div>
        </div>

        <p className="text-sm text-gray-500 font-medium">
            Present duration based
        </p>
    </div>

    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
            <div>
                <p className="text-xs font-black uppercase tracking-widest text-gray-400">
                    Phone Usage
                </p>

                <h3 className="text-3xl font-black text-gray-900 mt-2">
                    {formatDuration(summary?.total_phone_seconds || 0)}
                </h3>
            </div>

            <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white"
                style={{ backgroundColor: '#dc2626' }}
            >
                <Smartphone className="w-6 h-6" />
            </div>
        </div>

        <p className="text-sm text-gray-500 font-medium">
            Total detected usage
        </p>
    </div>
</div>

{/* CLEAN SECONDARY SUMMARY */}
<div className="reports-secondary-stats-grid">
    <div className="reports-stat-card bg-white border border-gray-200 rounded-2xl shadow-sm p-4 flex items-center gap-4 dark:bg-gray-800 dark:border-gray-700">
        <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
        </div>

        <div>
            <p className="text-xs font-black uppercase tracking-widest text-gray-400">
                Avg Engagement
            </p>

            <p className="text-xl font-black text-gray-900">
                {summary?.average_engagement || 0}%
            </p>
        </div>
    </div>

    <div className="reports-stat-card bg-white border border-gray-200 rounded-2xl shadow-sm p-4 flex items-center gap-4 dark:bg-gray-800 dark:border-gray-700">
        <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
        </div>

        <div>
            <p className="text-xs font-black uppercase tracking-widest text-gray-400">
                Avg Distraction
            </p>

            <p className="text-xl font-black text-gray-900">
                {summary?.average_distraction || 0}%
            </p>
        </div>
    </div>

    <div className="reports-stat-card bg-white border border-gray-200 rounded-2xl shadow-sm p-4 flex items-center gap-4 dark:bg-gray-800 dark:border-gray-700">
        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Activity className="w-5 h-5" />
        </div>

        <div>
            <p className="text-xs font-black uppercase tracking-widest text-gray-400">
                Talking Time
            </p>

            <p className="text-xl font-black text-gray-900">
                {formatDuration(summary?.total_talking_seconds || 0)}
            </p>
        </div>
    </div>

    <div className="reports-stat-card bg-white border border-gray-200 rounded-2xl shadow-sm p-4 flex items-center gap-4 dark:bg-gray-800 dark:border-gray-700">
        <div className="w-10 h-10 rounded-xl bg-yellow-50 text-yellow-600 flex items-center justify-center">
            <Eye className="w-5 h-5" />
        </div>

        <div>
            <p className="text-xs font-black uppercase tracking-widest text-gray-400">
                Head Turn Time
            </p>

            <p className="text-xl font-black text-gray-900">
                {formatDuration(summary?.total_head_turn_seconds || 0)}
            </p>
        </div>
    </div>

    <div className="reports-stat-card bg-white border border-gray-200 rounded-2xl shadow-sm p-4 flex items-center gap-4 dark:bg-gray-800 dark:border-gray-700">
        <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
        </div>

        <div>
            <p className="text-xs font-black uppercase tracking-widest text-gray-400">
                Hand Raises
            </p>

            <p className="text-xl font-black text-gray-900">
                {summary?.total_hand_raises || 0}
            </p>
        </div>
    </div>
</div>

            {/* REPORT TABS */}
            <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-5 border-b border-gray-100 print:hidden">
                    <div className="flex flex-wrap gap-3">
                        <TabButton
                            active={activeTab === 'classes'}
                            onClick={() => setActiveTab('classes')}
                            icon={<FileSpreadsheet className="w-5 h-5" />}
                            label="By Classes"
                        />

                        <TabButton
                            active={activeTab === 'students'}
                            onClick={() => setActiveTab('students')}
                            icon={<Users className="w-5 h-5" />}
                            label="By Students"
                        />

                        <TabButton
                            active={activeTab === 'phone'}
                            onClick={() => setActiveTab('phone')}
                            icon={<Smartphone className="w-5 h-5" />}
                            label="Phone Usage"
                        />
                    </div>

                    <div className="flex flex-wrap gap-3">
<ActionButton
    variant="red"
    onClick={() => downloadPdf(activeTab)}
>
    <FileText className="w-5 h-5" />
    <span>PDF</span>
</ActionButton>

<ActionButton
    variant="dark"
    onClick={() => downloadCsv(activeTab)}
>
    <Download className="w-5 h-5" />
    <span>CSV</span>
</ActionButton>
                    </div>
                </div>

                <div className="p-5">
                    {loading ? (
                        <div className="py-20 text-center">
                            <RefreshCcw className="w-10 h-10 mx-auto text-blue-500 animate-spin mb-4" />
                            <p className="font-bold text-gray-500">Loading reports...</p>
                        </div>
                    ) : activeTab === 'classes' ? (
                        <ClassesTable
                            reports={filteredClassReports}
                            formatDuration={formatDuration}
                            getAttendanceBadge={getAttendanceBadge}
                            getEngagementBadge={getEngagementBadge}
                            getDistractionBadge={getDistractionBadge}
                            getClassEngagement={getClassEngagement}
                            onView={openClassDetail}
                            onDownloadPdf={downloadClassPdf}
                        />
                    ) : activeTab === 'students' ? (
                        <StudentsTable
                            reports={filteredStudentReports}
                            formatDuration={formatDuration}
                            getAttendanceBadge={getAttendanceBadge}
                            getEngagementBadge={getEngagementBadge}
                            getDistractionBadge={getDistractionBadge}
                            getRiskBadge={getRiskBadge}
                            getImageSrc={getImageSrc}
                            getInitial={getInitial}
                            getStudentEngagement={getStudentEngagement}
                        />
                    ) : (
                        <PhoneUsageTable
                            reports={filteredPhoneReports}
                            formatDuration={formatDuration}
                            getPhoneBadge={getPhoneBadge}
                            getImageSrc={getImageSrc}
                            getInitial={getInitial}
                        />
                    )}
                </div>
            </div>

            {lastUpdated && (
                <p className="text-center text-xs text-gray-400 font-bold print:hidden">
                    Last updated at {lastUpdated}
                </p>
            )}

            {/* CLASS DETAIL MODAL */}
            {selectedClass && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
                    <div className="bg-white rounded-[2rem] max-w-7xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
                        <div className="p-6 border-b border-gray-100 flex items-start justify-between gap-4">
                            <div>
                                <h2 className="text-3xl font-black text-gray-900">
                                    Class #{selectedClass.class_id} Report
                                </h2>

                                <p className="text-gray-500 font-medium mt-1">
                                    {selectedClass.start_time} • Duration: {formatDuration(selectedClass.duration_seconds)}
                                </p>
                            </div>

                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => downloadClassPdf(selectedClass.class_id)}
                                    className="inline-flex items-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold transition"
                                >
                                    <FileText className="w-5 h-5" />
                                    Download PDF
                                </button>

                                <button
                                    onClick={() => setSelectedClass(null)}
                                    className="w-11 h-11 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition"
                                >
                                    <XCircle className="w-6 h-6 text-gray-500" />
                                </button>
                            </div>
                        </div>

                        <div className="p-6 overflow-y-auto max-h-[70vh]">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="text-xs font-black uppercase tracking-widest text-gray-400 border-b">
                                        <th className="p-4">Student</th>
                                        <th className="p-4 text-center">Attendance</th>
                                        <th className="p-4 text-center">Present Time</th>
                                        <th className="p-4 text-center">Engagement</th>
                                        <th className="p-4 text-center">Distraction</th>
                                        <th className="p-4 text-center">Phone</th>
                                        <th className="p-4 text-center">Talk</th>
                                        <th className="p-4 text-center">Head</th>
                                        <th className="p-4 text-center">Hands</th>
                                        <th className="p-4 text-center">In/Out</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {selectedClass.students.map((student) => {
                                        const imageSrc = getImageSrc(student.image_url);
                                        const engagement = getDetailEngagement(student);
                                        const distraction = safeNumber(student.distraction_percent);

                                        return (
                                            <tr key={student.student_id} className="hover:bg-gray-50">
                                                <td className="p-4">
                                                    <div className="flex items-center gap-3">
                                                        {imageSrc ? (
                                                            <img
                                                                src={imageSrc}
                                                                alt={student.name}
                                                                className="w-11 h-11 rounded-xl object-cover border border-gray-200"
                                                            />
                                                        ) : (
                                                            <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 font-black">
                                                                {getInitial(student.name)}
                                                            </div>
                                                        )}

                                                        <div>
                                                            <p className="font-black text-gray-800">
                                                                {student.name}
                                                            </p>

                                                            <p className="text-xs text-gray-400 font-bold">
                                                                ID: {student.student_id}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="p-4 text-center">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${getAttendanceBadge(student.attendance_percentage)}`}>
                                                        {student.attendance_percentage}% {student.attendance_status}
                                                    </span>
                                                </td>

                                                <td className="p-4 text-center font-bold text-gray-600">
                                                    {formatDuration(student.present_duration_seconds)}
                                                </td>

                                                <td className="p-4 text-center">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${getEngagementBadge(engagement)}`}>
                                                        {engagement}%
                                                    </span>
                                                </td>

                                                <td className="p-4 text-center">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${getDistractionBadge(distraction)}`}>
                                                        {distraction}%
                                                    </span>
                                                </td>

                                                <td className="p-4 text-center font-bold text-red-500">
                                                    {formatDuration(student.phone_usage_seconds)}
                                                </td>

                                                <td className="p-4 text-center font-bold text-gray-600">
                                                    {formatDuration(student.talking_seconds)}
                                                </td>

                                                <td className="p-4 text-center font-bold text-gray-600">
                                                    {formatDuration(student.head_turn_seconds)}
                                                </td>

                                                <td className="p-4 text-center font-black text-gray-800">
                                                    {student.hand_raised_count}
                                                </td>

                                                <td className="p-4 text-center font-bold text-gray-500">
                                                    {student.in_out?.length || 0}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>

                            {selectedClass.students.length === 0 && (
                                <EmptyState message="No students found for this class." />
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function SummaryCard({
    title,
    value,
    icon,
    helper,
    tone
}: {
    title: string;
    value: string | number;
    icon: ReactNode;
    helper: string;
    tone: 'blue' | 'purple' | 'green' | 'red';
}) {
    const tones = {
        blue: 'from-blue-500 to-cyan-500 shadow-blue-100',
        purple: 'from-purple-500 to-indigo-500 shadow-purple-100',
        green: 'from-green-500 to-emerald-500 shadow-green-100',
        red: 'from-red-500 to-orange-500 shadow-red-100',
    };

    return (
        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 hover:shadow-md transition">
            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${tones[tone]} text-white flex items-center justify-center shadow-lg mb-5`}>
                {icon}
            </div>

            <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-2">
                {title}
            </p>

            <h3 className="text-3xl font-black text-gray-900">
                {value}
            </h3>

            <p className="text-sm text-gray-500 font-medium mt-2">
                {helper}
            </p>
        </div>
    );
}

function MiniStat({
    label,
    value,
    icon
}: {
    label: string;
    value: string | number;
    icon: ReactNode;
}) {
    return (
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-gray-100 text-gray-600 flex items-center justify-center">
                {icon}
            </div>

            <div>
                <p className="text-xs font-black uppercase tracking-widest text-gray-400">
                    {label}
                </p>

                <p className="text-xl font-black text-gray-900">
                    {value}
                </p>
            </div>
        </div>
    );
}

function TabButton({
    active,
    onClick,
    icon,
    label
}: {
    active: boolean;
    onClick: () => void;
    icon: ReactNode;
    label: string;
}) {
    return (
        <button
            onClick={onClick}
            className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-black transition ${
                active
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-100'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
        >
            {icon}
            {label}
        </button>
    );
}

function ClassesTable({
    reports,
    formatDuration,
    getAttendanceBadge,
    getEngagementBadge,
    getDistractionBadge,
    getClassEngagement,
    onView,
    onDownloadPdf
}: {
    reports: ClassReport[];
    formatDuration: (seconds: number) => string;
    getAttendanceBadge: (percentage: number) => string;
    getEngagementBadge: (percentage: number) => string;
    getDistractionBadge: (percentage: number) => string;
    getClassEngagement: (report: ClassReport) => number;
    onView: (classId: number) => void;
    onDownloadPdf: (classId: number) => void;
}) {
    if (reports.length === 0) {
        return <EmptyState message="No class reports found." />;
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead>
                    <tr className="text-xs font-black uppercase tracking-widest text-gray-400 border-b border-gray-100">
                        <th className="p-4">Class</th>
                        <th className="p-4 text-center">Duration</th>
                        <th className="p-4 text-center">Students</th>
                        <th className="p-4 text-center">Present</th>
                        <th className="p-4 text-center">Attendance</th>
                        <th className="p-4 text-center">Engagement</th>
                        <th className="p-4 text-center">Distraction</th>
                        <th className="p-4 text-center">Phone</th>
                        <th className="p-4 text-center print:hidden">Action</th>
                    </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                    {reports.map((report) => {
                        const engagement = getClassEngagement(report);
                        const distraction = Number(report.distraction_percent || 0);

                        return (
                            <tr key={report.class_id} className="hover:bg-gray-50 transition">
                                <td className="p-4">
                                    <p className="font-black text-gray-900">
                                        Class #{report.class_id}
                                    </p>

                                    <p className="text-xs text-gray-400 font-bold">
                                        {report.start_time || report.date}
                                    </p>
                                </td>

                                <td className="p-4 text-center font-bold text-gray-600">
                                    {formatDuration(report.duration_seconds)}
                                </td>

                                <td className="p-4 text-center font-black text-gray-800">
                                    {report.total_students}
                                </td>

                                <td className="p-4 text-center">
                                    <span className="text-green-600 font-black">
                                        {report.present_count}
                                    </span>
                                    <span className="text-gray-300 mx-1">/</span>
                                    <span className="text-red-500 font-black">
                                        {report.absent_count}
                                    </span>
                                </td>

                                <td className="p-4 text-center">
                                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${getAttendanceBadge(report.average_attendance)}`}>
                                        {report.average_attendance}%
                                    </span>
                                </td>

                                <td className="p-4 text-center">
                                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${getEngagementBadge(engagement)}`}>
                                        {engagement}%
                                    </span>
                                </td>

                                <td className="p-4 text-center">
                                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${getDistractionBadge(distraction)}`}>
                                        {distraction}%
                                    </span>
                                </td>

                                <td className="p-4 text-center font-bold text-red-500">
                                    {formatDuration(report.phone_usage_seconds)}
                                </td>

                                <td className="p-4 text-center print:hidden">
                                    <div className="flex items-center justify-center gap-2">
<ActionButton
    variant="blue"
    onClick={() => onView(report.class_id)}
>
    <Eye className="w-4 h-4" />
    <span>View</span>
</ActionButton>

<ActionButton
    variant="red"
    onClick={() => onDownloadPdf(report.class_id)}
>
    <FileText className="w-4 h-4" />
    <span>PDF</span>
</ActionButton>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function StudentsTable({
    reports,
    formatDuration,
    getAttendanceBadge,
    getEngagementBadge,
    getDistractionBadge,
    getRiskBadge,
    getImageSrc,
    getInitial,
    getStudentEngagement
}: {
    reports: StudentReport[];
    formatDuration: (seconds: number) => string;
    getAttendanceBadge: (percentage: number) => string;
    getEngagementBadge: (percentage: number) => string;
    getDistractionBadge: (percentage: number) => string;
    getRiskBadge: (risk: string) => string;
    getImageSrc: (imageUrl?: string | null) => string | null;
    getInitial: (name: string) => string;
    getStudentEngagement: (student: StudentReport) => number;
}) {
    if (reports.length === 0) {
        return <EmptyState message="No student reports found." />;
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead>
                    <tr className="text-xs font-black uppercase tracking-widest text-gray-400 border-b border-gray-100">
                        <th className="p-4">Student</th>
                        <th className="p-4 text-center">Classes</th>
                        <th className="p-4 text-center">Attendance</th>
                        <th className="p-4 text-center">Engagement</th>
                        <th className="p-4 text-center">Distraction</th>
                        <th className="p-4 text-center">Present Time</th>
                        <th className="p-4 text-center">Phone</th>
                        <th className="p-4 text-center">Talk</th>
                        <th className="p-4 text-center">Risk</th>
                    </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                    {reports.map((student) => {
                        const imageSrc = getImageSrc(student.image_url);
                        const engagement = getStudentEngagement(student);
                        const distraction = Number(student.distraction_percent || 0);

                        return (
                            <tr key={student.student_id} className="hover:bg-gray-50 transition">
                                <td className="p-4">
                                    <div className="flex items-center gap-3">
                                        {imageSrc ? (
                                            <img
                                                src={imageSrc}
                                                alt={student.name}
                                                className="w-11 h-11 rounded-xl object-cover border border-gray-200"
                                            />
                                        ) : (
                                            <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 font-black">
                                                {getInitial(student.name)}
                                            </div>
                                        )}

                                        <div>
                                            <p className="font-black text-gray-900">
                                                {student.name}
                                            </p>

                                            <p className="text-xs text-gray-400 font-bold">
                                                ID: {student.student_id}
                                            </p>
                                        </div>
                                    </div>
                                </td>

                                <td className="p-4 text-center font-bold">
                                    <span className="text-green-600">
                                        {student.present_classes}
                                    </span>
                                    <span className="text-gray-300 mx-1">/</span>
                                    <span className="text-gray-700">
                                        {student.total_classes}
                                    </span>
                                </td>

                                <td className="p-4 text-center">
                                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${getAttendanceBadge(student.average_attendance)}`}>
                                        {student.average_attendance}%
                                    </span>
                                </td>

                                <td className="p-4 text-center">
                                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${getEngagementBadge(engagement)}`}>
                                        {engagement}%
                                    </span>
                                </td>

                                <td className="p-4 text-center">
                                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${getDistractionBadge(distraction)}`}>
                                        {distraction}%
                                    </span>
                                </td>

                                <td className="p-4 text-center font-bold text-gray-600">
                                    {formatDuration(student.present_duration_seconds)}
                                </td>

                                <td className="p-4 text-center font-bold text-red-500">
                                    {formatDuration(student.phone_usage_seconds)}
                                </td>

                                <td className="p-4 text-center font-bold text-gray-600">
                                    {formatDuration(student.talking_seconds)}
                                </td>

                                <td className="p-4 text-center">
                                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${getRiskBadge(student.risk_level)}`}>
                                        {student.risk_level}
                                    </span>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function PhoneUsageTable({
    reports,
    formatDuration,
    getPhoneBadge,
    getImageSrc,
    getInitial
}: {
    reports: PhoneReport[];
    formatDuration: (seconds: number) => string;
    getPhoneBadge: (seconds: number) => string;
    getImageSrc: (imageUrl?: string | null) => string | null;
    getInitial: (name: string) => string;
}) {
    if (reports.length === 0) {
        return <EmptyState message="No phone usage records found." />;
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead>
                    <tr className="text-xs font-black uppercase tracking-widest text-gray-400 border-b border-gray-100">
                        <th className="p-4">Rank</th>
                        <th className="p-4">Student</th>
                        <th className="p-4 text-center">Total Classes</th>
                        <th className="p-4 text-center">Classes With Phone</th>
                        <th className="p-4 text-center">Total Phone Usage</th>
                        <th className="p-4 text-center">Max In One Class</th>
                        <th className="p-4 text-center">Status</th>
                    </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                    {reports.map((student, index) => {
                        const imageSrc = getImageSrc(student.image_url);

                        return (
                            <tr key={student.student_id} className="hover:bg-gray-50 transition">
                                <td className="p-4">
                                    <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 font-black flex items-center justify-center">
                                        {index + 1}
                                    </div>
                                </td>

                                <td className="p-4">
                                    <div className="flex items-center gap-3">
                                        {imageSrc ? (
                                            <img
                                                src={imageSrc}
                                                alt={student.name}
                                                className="w-11 h-11 rounded-xl object-cover border border-gray-200"
                                            />
                                        ) : (
                                            <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400 font-black">
                                                {getInitial(student.name)}
                                            </div>
                                        )}

                                        <div>
                                            <p className="font-black text-gray-900">
                                                {student.name}
                                            </p>

                                            <p className="text-xs text-gray-400 font-bold">
                                                ID: {student.student_id}
                                            </p>
                                        </div>
                                    </div>
                                </td>

                                <td className="p-4 text-center font-bold text-gray-700">
                                    {student.total_classes}
                                </td>

                                <td className="p-4 text-center font-bold text-gray-700">
                                    {student.classes_with_phone}
                                </td>

                                <td className="p-4 text-center font-black text-red-600">
                                    {formatDuration(student.phone_usage_seconds)}
                                </td>

                                <td className="p-4 text-center font-bold text-gray-700">
                                    {formatDuration(student.max_phone_seconds)}
                                </td>

                                <td className="p-4 text-center">
                                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${getPhoneBadge(student.phone_usage_seconds)}`}>
                                        {student.phone_usage_seconds >= 300
                                            ? 'High Usage'
                                            : student.phone_usage_seconds >= 120
                                            ? 'Medium Usage'
                                            : 'Low Usage'}
                                    </span>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function ActionButton({
    onClick,
    children,
    variant = 'dark'
}: {
    onClick: () => void;
    children: ReactNode;
    variant?: 'dark' | 'red' | 'blue';
}) {
    const styles = {
        dark: {
            backgroundColor: '#111827',
            color: '#ffffff',
            border: '1px solid #111827',
        },
        red: {
            backgroundColor: '#dc2626',
            color: '#ffffff',
            border: '1px solid #dc2626',
        },
        blue: {
            backgroundColor: '#2563eb',
            color: '#ffffff',
            border: '1px solid #2563eb',
        },
    };

    return (
        <button
            type="button"
            onClick={onClick}
            style={styles[variant]}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-black shadow-sm hover:opacity-90 transition"
        >
            {children}
        </button>
    );
}

function EmptyState({ message }: { message: string }) {
    return (
        <div className="py-20 text-center border-2 border-dashed border-gray-100 rounded-[2rem]">
            <AlertTriangle className="w-12 h-12 text-gray-300 mx-auto mb-4" />

            <p className="font-black text-gray-500">
                {message}
            </p>

            <p className="text-sm text-gray-400 mt-1">
                Try changing the date range or conduct a new class session.
            </p>
        </div>
    );
}