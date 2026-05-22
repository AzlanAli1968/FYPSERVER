import { useState } from 'react';
import { Calendar, Download, FileText, FileSpreadsheet, Search } from 'lucide-react';
import IllustrationPlaceholder from '../components/IllustrationPlaceholder';

interface AttendanceRecord {
  id: number;
  studentName: string;
  date: string;
  timeIn: string;
  status: 'Present' | 'Absent' | 'Late';
}

export default function Attendance() {
  const [searchTerm, setSearchTerm] = useState('');

  const attendanceRecords: AttendanceRecord[] = [
    { id: 1, studentName: 'Emma Johnson', date: '2025-11-30', timeIn: '9:05 AM', status: 'Present' },
    { id: 2, studentName: 'Liam Smith', date: '2025-11-30', timeIn: '9:00 AM', status: 'Present' },
    { id: 3, studentName: 'Olivia Williams', date: '2025-11-30', timeIn: '-', status: 'Absent' },
    { id: 4, studentName: 'Noah Brown', date: '2025-11-30', timeIn: '9:20 AM', status: 'Late' },
    { id: 5, studentName: 'Ava Jones', date: '2025-11-30', timeIn: '9:03 AM', status: 'Present' },
    { id: 6, studentName: 'Ethan Davis', date: '2025-11-30', timeIn: '9:00 AM', status: 'Present' },
    { id: 7, studentName: 'Sophia Miller', date: '2025-11-30', timeIn: '9:15 AM', status: 'Late' },
    { id: 8, studentName: 'Mason Wilson', date: '2025-11-30', timeIn: '9:02 AM', status: 'Present' },
  ];

  const filteredRecords = attendanceRecords.filter((record) =>
    record.studentName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Present':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'Absent':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'Late':
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex-1">
            <h2 className="text-gray-900 dark:text-white text-2xl mb-2">
              Attendance Management
            </h2>
            <p className="text-gray-500 dark:text-gray-400">
              Track and manage student attendance records
            </p>
          </div>
          <IllustrationPlaceholder
            width="w-48"
            height="h-32"
            text="Attendance Illustration"
            borderColor="border-blue-400"
            textColor="text-blue-500"
          />
        </div>
      </div>

      {/* Controls Section */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          {/* Search Bar */}
          <div className="flex-1 w-full lg:w-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search students..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none"
              />
            </div>
          </div>

          {/* Calendar Widget */}
          <div className="flex items-center gap-2 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl dark:bg-gray-700">
            <Calendar className="w-5 h-5 text-gray-400" />
            <span className="text-gray-700 dark:text-gray-300">Nov 30, 2025</span>
          </div>

          {/* Export Buttons */}
          <div className="flex gap-2">
            <button className="flex items-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all cursor-pointer">
              <FileText className="w-5 h-5" />
              PDF
            </button>
            <button className="flex items-center gap-2 px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all cursor-pointer">
              <FileSpreadsheet className="w-5 h-5" />
              Excel
            </button>
          </div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-4 text-left text-gray-700 dark:text-gray-300">
                  Student Name
                </th>
                <th className="px-6 py-4 text-left text-gray-700 dark:text-gray-300">
                  Date
                </th>
                <th className="px-6 py-4 text-left text-gray-700 dark:text-gray-300">
                  Time In
                </th>
                <th className="px-6 py-4 text-left text-gray-700 dark:text-gray-300">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredRecords.map((record) => (
                <tr
                  key={record.id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <td className="px-6 py-4 text-gray-900 dark:text-white">
                    {record.studentName}
                  </td>
                  <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                    {record.date}
                  </td>
                  <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                    {record.timeIn}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-3 py-1 rounded-full text-sm ${getStatusColor(
                        record.status
                      )}`}
                    >
                      {record.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-2xl p-6 shadow-sm">
          <h4 className="text-gray-700 dark:text-gray-300 mb-2">Present</h4>
          <p className="text-green-700 dark:text-green-400 text-3xl">24</p>
        </div>
        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 rounded-2xl p-6 shadow-sm">
          <h4 className="text-gray-700 dark:text-gray-300 mb-2">Late</h4>
          <p className="text-yellow-700 dark:text-yellow-400 text-3xl">4</p>
        </div>
        <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-2xl p-6 shadow-sm">
          <h4 className="text-gray-700 dark:text-gray-300 mb-2">Absent</h4>
          <p className="text-red-700 dark:text-red-400 text-3xl">4</p>
        </div>
      </div>
    </div>
  );
}