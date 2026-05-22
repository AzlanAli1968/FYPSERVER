import { useState } from 'react';
import { Search, Filter, UserCircle, X, TrendingUp, TrendingDown, Calendar, Award } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Student {
  id: number;
  name: string;
  rollNumber: string;
  attendance: number;
  engagementScore: number;
}

export default function StudentsList() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBy, setFilterBy] = useState('all');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showModal, setShowModal] = useState(false);

  const students: Student[] = [
    { id: 1, name: 'Emma Johnson', rollNumber: 'CS-2025-001', attendance: 95, engagementScore: 88 },
    { id: 2, name: 'Liam Smith', rollNumber: 'CS-2025-002', attendance: 92, engagementScore: 85 },
    { id: 3, name: 'Olivia Williams', rollNumber: 'CS-2025-003', attendance: 78, engagementScore: 72 },
    { id: 4, name: 'Noah Brown', rollNumber: 'CS-2025-004', attendance: 88, engagementScore: 90 },
    { id: 5, name: 'Ava Jones', rollNumber: 'CS-2025-005', attendance: 96, engagementScore: 92 },
    { id: 6, name: 'Ethan Davis', rollNumber: 'CS-2025-006', attendance: 85, engagementScore: 80 },
    { id: 7, name: 'Sophia Miller', rollNumber: 'CS-2025-007', attendance: 90, engagementScore: 86 },
    { id: 8, name: 'Mason Wilson', rollNumber: 'CS-2025-008', attendance: 82, engagementScore: 78 },
    { id: 9, name: 'Isabella Moore', rollNumber: 'CS-2025-009', attendance: 94, engagementScore: 89 },
    { id: 10, name: 'James Taylor', rollNumber: 'CS-2025-010', attendance: 87, engagementScore: 83 },
  ];

  const filteredStudents = students.filter((student) =>
    student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.rollNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600 dark:text-green-400';
    if (score >= 75) return 'text-blue-600 dark:text-blue-400';
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getScoreBg = (score: number) => {
    if (score >= 90) return 'bg-green-100 dark:bg-green-900/30';
    if (score >= 75) return 'bg-blue-100 dark:bg-blue-900/30';
    if (score >= 60) return 'bg-yellow-100 dark:bg-yellow-900/30';
    return 'bg-red-100 dark:bg-red-900/30';
  };

  const handleViewDetails = (student: Student) => {
    setSelectedStudent(student);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedStudent(null);
  };

  // Mock data for student details
  const getStudentAttendanceHistory = () => [
    { date: 'Nov 25', status: 'Present' },
    { date: 'Nov 26', status: 'Present' },
    { date: 'Nov 27', status: 'Late' },
    { date: 'Nov 28', status: 'Present' },
    { date: 'Nov 29', status: 'Present' },
    { date: 'Nov 30', status: 'Present' },
  ];

  const getStudentEngagementTrend = () => [
    { week: 'Week 1', score: 75 },
    { week: 'Week 2', score: 80 },
    { week: 'Week 3', score: 85 },
    { week: 'Week 4', score: 88 },
  ];

  const handleDownloadStudentReport = (student: Student, format: 'pdf' | 'excel') => {
    // Placeholder function to handle report download
    console.log(`Download ${format} report for ${student.name}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
        <h2 className="text-gray-900 dark:text-white text-2xl mb-2">Students List</h2>
        <p className="text-gray-500 dark:text-gray-400">
          Manage and monitor all students in your classroom
        </p>
      </div>

      {/* Search and Filter */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or roll number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none"
              />
            </div>
          </div>

          {/* Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-400" />
            <select
              value={filterBy}
              onChange={(e) => setFilterBy(e.target.value)}
              className="px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none"
            >
              <option value="all">All Students</option>
              <option value="high-attendance">High Attendance ({'>'}90%)</option>
              <option value="low-attendance">Low Attendance ({'<'}80%)</option>
              <option value="high-engagement">High Engagement ({'>'}85)</option>
              <option value="low-engagement">Low Engagement ({'<'}75)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Students Grid/Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredStudents.map((student) => (
          <div
            key={student.id}
            className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all"
          >
            {/* Student Photo/Avatar */}
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 border-2 border-dashed border-purple-400 flex items-center justify-center rounded-full text-xs text-purple-500 dark:text-purple-400 flex-shrink-0">
                <UserCircle className="w-12 h-12" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-gray-900 dark:text-white truncate">
                  {student.name}
                </h4>
                <p className="text-gray-500 dark:text-gray-400 text-sm">
                  {student.rollNumber}
                </p>
              </div>
            </div>

            {/* Stats */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-400 text-sm">Attendance</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        student.attendance >= 90
                          ? 'bg-green-500'
                          : student.attendance >= 75
                          ? 'bg-blue-500'
                          : 'bg-yellow-500'
                      }`}
                      style={{ width: `${student.attendance}%` }}
                    />
                  </div>
                  <span className={`text-sm ${getScoreColor(student.attendance)}`}>
                    {student.attendance}%
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-400 text-sm">Engagement</span>
                <span
                  className={`px-3 py-1 rounded-full text-sm ${getScoreBg(
                    student.engagementScore
                  )} ${getScoreColor(student.engagementScore)}`}
                >
                  {student.engagementScore}/100
                </span>
              </div>
            </div>

            {/* Action Button */}
            <button
              className="w-full mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
              onClick={() => handleViewDetails(student)}
            >
              View Details
            </button>
          </div>
        ))}
      </div>

      {/* Alternative Table View */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-gray-900 dark:text-white">Table View</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-4 text-left text-gray-700 dark:text-gray-300">
                  Photo
                </th>
                <th className="px-6 py-4 text-left text-gray-700 dark:text-gray-300">
                  Student Name
                </th>
                <th className="px-6 py-4 text-left text-gray-700 dark:text-gray-300">
                  Roll Number
                </th>
                <th className="px-6 py-4 text-left text-gray-700 dark:text-gray-300">
                  Attendance %
                </th>
                <th className="px-6 py-4 text-left text-gray-700 dark:text-gray-300">
                  Engagement Score
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredStudents.map((student) => (
                <tr
                  key={student.id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="w-10 h-10 border-2 border-dashed border-purple-400 flex items-center justify-center rounded-full">
                      <UserCircle className="w-8 h-8 text-purple-500 dark:text-purple-400" />
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-900 dark:text-white">
                    {student.name}
                  </td>
                  <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                    {student.rollNumber}
                  </td>
                  <td className="px-6 py-4">
                    <span className={getScoreColor(student.attendance)}>
                      {student.attendance}%
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-3 py-1 rounded-full text-sm ${getScoreBg(
                        student.engagementScore
                      )} ${getScoreColor(student.engagementScore)}`}
                    >
                      {student.engagementScore}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Details Modal */}
      {showModal && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 border-2 border-dashed border-purple-400 flex items-center justify-center rounded-full">
                  <UserCircle className="w-12 h-12 text-purple-500 dark:text-purple-400" />
                </div>
                <div>
                  <h3 className="text-gray-900 dark:text-white text-2xl">{selectedStudent.name}</h3>
                  <p className="text-gray-500 dark:text-gray-400">{selectedStudent.rollNumber}</p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-6 h-6 text-gray-600 dark:text-gray-400" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Overview Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <span className="text-gray-600 dark:text-gray-400 text-sm">Attendance Rate</span>
                  </div>
                  <p className="text-blue-700 dark:text-blue-400 text-2xl">{selectedStudent.attendance}%</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">28/32 classes attended</p>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Award className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                    <span className="text-gray-600 dark:text-gray-400 text-sm">Engagement Score</span>
                  </div>
                  <p className="text-purple-700 dark:text-purple-400 text-2xl">{selectedStudent.engagementScore}/100</p>
                  <div className="flex items-center gap-1 mt-1">
                    <TrendingUp className="w-4 h-4 text-green-500" />
                    <p className="text-sm text-green-500">+5 from last month</p>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
                    <span className="text-gray-600 dark:text-gray-400 text-sm">Performance</span>
                  </div>
                  <p className="text-green-700 dark:text-green-400 text-2xl">Excellent</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Top 15% of class</p>
                </div>
              </div>

              {/* Engagement Trend Chart */}
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-6">
                <h4 className="text-gray-900 dark:text-white mb-4">Engagement Trend</h4>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={getStudentEngagementTrend()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
                    <XAxis dataKey="week" stroke="#6B7280" />
                    <YAxis stroke="#6B7280" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1F2937',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#fff',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#8B5CF6"
                      strokeWidth={3}
                      dot={{ fill: '#8B5CF6', r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Recent Attendance History */}
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-6">
                <h4 className="text-gray-900 dark:text-white mb-4">Recent Attendance</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {getStudentAttendanceHistory().map((record, index) => (
                    <div
                      key={index}
                      className="bg-white dark:bg-gray-800 rounded-lg p-3 flex items-center justify-between"
                    >
                      <span className="text-gray-700 dark:text-gray-300 text-sm">{record.date}</span>
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          record.status === 'Present'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                            : record.status === 'Late'
                            ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        }`}
                      >
                        {record.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Alerts */}
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-6">
                <h4 className="text-gray-900 dark:text-white mb-4">Recent Alerts</h4>
                <div className="space-y-3">
                  <div className="bg-white dark:bg-gray-800 rounded-lg p-4 flex items-start gap-3">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
                    <div className="flex-1">
                      <p className="text-gray-900 dark:text-white text-sm">Phone detected during lecture</p>
                      <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">Nov 28, 10:45 AM</p>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-gray-800 rounded-lg p-4 flex items-start gap-3">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <div className="flex-1">
                      <p className="text-gray-900 dark:text-white text-sm">Low attention detected</p>
                      <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">Nov 27, 11:20 AM</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button 
                  onClick={() => handleDownloadStudentReport(selectedStudent, 'pdf')}
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  Download PDF Report
                </button>
                <button 
                  onClick={() => handleDownloadStudentReport(selectedStudent, 'excel')}
                  className="flex-1 px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors cursor-pointer"
                >
                  Download Excel Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}