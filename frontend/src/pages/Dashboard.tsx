// src/pages/Dashboard.tsx

import { Users, UserCheck, Activity, AlertCircle, TrendingUp } from 'lucide-react';
import StatCard from '../components/StatCard';
// 1. CHANGE IMPORT: Remove old LiveCamera, import AttendanceMonitor
import AttendanceMonitor from '../components/AttendanceMonitor'; 
import IllustrationPlaceholder from '../components/IllustrationPlaceholder';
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

export default function Dashboard() {
    // Mock data for charts
    const attendanceData = [
        { date: 'Mon', present: 28, absent: 4 },
        { date: 'Tue', present: 30, absent: 2 },
        { date: 'Wed', present: 26, absent: 6 },
        { date: 'Thu', present: 29, absent: 3 },
        { date: 'Fri', present: 31, absent: 1 },
    ];

    const engagementData = [
        { time: '9:00', engagement: 85 },
        { time: '9:30', engagement: 78 },
        { time: '10:00', engagement: 92 },
        { time: '10:30', engagement: 88 },
        { time: '11:00', engagement: 75 },
        { time: '11:30', engagement: 82 },
    ];

    const distractionData = [
        { name: 'Phone Use', value: 12 },
        { name: 'Looking Away', value: 8 },
        { name: 'Sleeping', value: 3 },
        { name: 'Talking', value: 5 },
    ];

    const COLORS = ['#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B'];

    return (
        <div className="space-y-6">
            {/* Live Monitor and Greeting Section */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h2 className="text-gray-900 dark:text-white text-2xl mb-1">
                            Welcome to Your Classroom
                        </h2>
                        <p className="text-gray-500 dark:text-gray-400">
                            Monitor student engagement and attendance in real-time
                        </p>
                    </div>
                </div>
                
                {/* 2. REMOVE IllustrationPlaceholder */}
                {/* 3. INSERT AttendanceMonitor Component */}
                <div className="mt-6">
                    <AttendanceMonitor /> 
                </div>

            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Total Students"
                    value="32"
                    icon={Users}
                    gradient="from-white to-blue-50 dark:from-gray-800 dark:to-blue-900/20"
                    iconColor="bg-blue-500"
                    trend={
                        <span className="text-blue-600 dark:text-blue-400 flex items-center gap-1">
                            <TrendingUp className="w-4 h-4" />
                            +2 this week
                        </span>
                    }
                />
                {/* ... other StatCard components remain here ... */}
                <StatCard
                    title="Present Today"
                    value="28"
                    icon={UserCheck}
                    gradient="from-white to-green-50 dark:from-gray-800 dark:to-green-900/20"
                    iconColor="bg-green-500"
                    trend={<span className="text-green-600 dark:text-green-400">87.5% attendance</span>}
                />
                <StatCard
                    title="Avg Engagement"
                    value="83%"
                    icon={Activity}
                    gradient="from-white to-purple-50 dark:from-gray-800 dark:to-purple-900/20"
                    iconColor="bg-purple-500"
                    trend={
                        <span className="text-purple-600 dark:text-purple-400 flex items-center gap-1">
                            <TrendingUp className="w-4 h-4" />
                            +5% vs last week
                        </span>
                    }
                />
                <StatCard
                    title="Distraction Events"
                    value="28"
                    icon={AlertCircle}
                    gradient="from-white to-orange-50 dark:from-gray-800 dark:to-orange-900/20"
                    iconColor="bg-orange-500"
                    trend={<span className="text-orange-600 dark:text-orange-400">Last hour: 5</span>}
                />
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Attendance Trend */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
                    <h3 className="text-gray-900 dark:text-white mb-4">Attendance Trend</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={attendanceData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
                            <XAxis dataKey="date" stroke="#6B7280" />
                            <YAxis stroke="#6B7280" />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#1F2937',
                                    border: 'none',
                                    borderRadius: '8px',
                                    color: '#fff',
                                }}
                            />
                            <Legend />
                            <Line
                                type="monotone"
                                dataKey="present"
                                stroke="#10B981"
                                strokeWidth={2}
                                dot={{ fill: '#10B981' }}
                            />
                            <Line
                                type="monotone"
                                dataKey="absent"
                                stroke="#EF4444"
                                strokeWidth={2}
                                dot={{ fill: '#EF4444' }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Engagement Timeline */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
                    <h3 className="text-gray-900 dark:text-white mb-4">Engagement Timeline</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={engagementData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
                            <XAxis dataKey="time" stroke="#6B7280" />
                            <YAxis stroke="#6B7280" />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#1F2937',
                                    border: 'none',
                                    borderRadius: '8px',
                                    color: '#fff',
                                }}
                            />
                            <Bar dataKey="engagement" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Distraction Events Breakdown */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
                    <h3 className="text-gray-900 dark:text-white mb-4">Distraction Events</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={distractionData}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                outerRadius={100}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                {distractionData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                {/* Quick Stats */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
                    <h3 className="text-gray-900 dark:text-white mb-4">Today's Summary</h3>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                            <span className="text-gray-700 dark:text-gray-300">Class Duration</span>
                            <span className="text-blue-600 dark:text-blue-400">2h 30m</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-xl">
                            <span className="text-gray-700 dark:text-gray-300">Active Participation</span>
                            <span className="text-green-600 dark:text-green-400">24 students</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
                            <span className="text-gray-700 dark:text-gray-300">Questions Asked</span>
                            <span className="text-purple-600 dark:text-purple-400">18</span>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/20 rounded-xl">
                            <span className="text-gray-700 dark:text-gray-300">Peak Engagement</span>
                            <span className="text-orange-600 dark:text-orange-400">10:00 AM</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}