import { useState } from 'react';
import { FileText, FileSpreadsheet, Calendar, Filter, Users } from 'lucide-react';
import IllustrationPlaceholder from '../components/IllustrationPlaceholder';

export default function Reports() {
  const [reportType, setReportType] = useState('all');
  const [dateRange, setDateRange] = useState('month');

  const reportOptions = [
    {
      id: 'attendance',
      title: 'Attendance Report',
      description: 'Complete attendance records for all students',
      icon: Users,
      color: 'blue',
      type: 'attendance',
    },
    {
      id: 'engagement',
      title: 'Engagement Analytics Report',
      description: 'Detailed engagement metrics and trends',
      icon: FileText,
      color: 'purple',
      type: 'engagement',
    },
    {
      id: 'alerts',
      title: 'Alerts & Incidents Report',
      description: 'Summary of all alerts and classroom incidents',
      icon: FileText,
      color: 'orange',
      type: 'alerts',
    },
    {
      id: 'comprehensive',
      title: 'Comprehensive Class Report',
      description: 'All student details, attendance, engagement, and alerts',
      icon: FileSpreadsheet,
      color: 'green',
      type: 'all',
    },
  ];

  // Filter reports based on selected report type
  const filteredReports = reportOptions.filter((report) => {
    if (reportType === 'all') return true;
    return report.type === reportType;
  });

  // Get date range label
  const getDateRangeLabel = () => {
    switch (dateRange) {
      case 'week':
        return 'Nov 23 - Nov 30, 2025';
      case 'month':
        return 'November 2025';
      case 'semester':
        return 'Fall Semester 2025';
      case 'year':
        return 'Year 2025';
      case 'custom':
        return 'Custom Date Range';
      default:
        return dateRange;
    }
  };

  const handleDownload = (format: 'pdf' | 'excel', reportId: string) => {
    // Mock download function with date range info
    const dateInfo = getDateRangeLabel();
    console.log(`Downloading ${reportId} report for ${dateInfo} in ${format} format`);
    alert(`Downloading ${reportId} report\nDate Range: ${dateInfo}\nFormat: ${format.toUpperCase()}`);
  };

  const getColorClasses = (color: string) => {
    const colors: { [key: string]: { bg: string; icon: string; button: string } } = {
      blue: {
        bg: 'from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20',
        icon: 'bg-blue-500',
        button: 'bg-blue-600 hover:bg-blue-700',
      },
      purple: {
        bg: 'from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20',
        icon: 'bg-purple-500',
        button: 'bg-purple-600 hover:bg-purple-700',
      },
      orange: {
        bg: 'from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20',
        icon: 'bg-orange-500',
        button: 'bg-orange-600 hover:bg-orange-700',
      },
      green: {
        bg: 'from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20',
        icon: 'bg-green-500',
        button: 'bg-green-600 hover:bg-green-700',
      },
    };
    return colors[color] || colors.blue;
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex-1">
            <h2 className="text-gray-900 dark:text-white text-2xl mb-2">Reports & Downloads</h2>
            <p className="text-gray-500 dark:text-gray-400">
              Generate and download comprehensive classroom reports
            </p>
          </div>
          <IllustrationPlaceholder
            width="w-48"
            height="h-32"
            text="Reports Illustration"
            borderColor="border-green-400"
            textColor="text-green-500"
          />
        </div>
      </div>

      {/* Filters Section */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Date Range Filter */}
          <div>
            <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
              Date Range
            </label>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-gray-400" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none cursor-pointer"
              >
                <option value="week">Last Week</option>
                <option value="month">Last Month</option>
                <option value="semester">This Semester</option>
                <option value="year">This Year</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>
          </div>

          {/* Report Type Filter */}
          <div>
            <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
              Report Type
            </label>
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none cursor-pointer"
              >
                <option value="all">All Reports</option>
                <option value="attendance">Attendance Only</option>
                <option value="engagement">Engagement Only</option>
                <option value="alerts">Alerts Only</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Report Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredReports.length > 0 ? (
          filteredReports.map((report) => {
            const colors = getColorClasses(report.color);
            const Icon = report.icon;

            return (
              <div
                key={report.id}
                className={`bg-gradient-to-br ${colors.bg} rounded-2xl p-6 shadow-sm hover:shadow-md transition-all`}
              >
                <div className="flex items-start gap-4 mb-4">
                  <div className={`w-12 h-12 ${colors.icon} rounded-xl flex items-center justify-center flex-shrink-0`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-gray-900 dark:text-white mb-1">{report.title}</h3>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                      {report.description}
                    </p>
                  </div>
                </div>

                {/* Download Buttons */}
                <div className="flex gap-3">
                  <button
                    onClick={() => handleDownload('pdf', report.id)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors shadow-sm cursor-pointer"
                  >
                    <FileText className="w-5 h-5" />
                    PDF
                  </button>
                  <button
                    onClick={() => handleDownload('excel', report.id)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors shadow-sm cursor-pointer"
                  >
                    <FileSpreadsheet className="w-5 h-5" />
                    Excel
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-2 text-center py-12 bg-white dark:bg-gray-800 rounded-2xl">
            <p className="text-gray-500 dark:text-gray-400">No reports match the selected filters</p>
            <button
              onClick={() => {
                setReportType('all');
                setDateRange('month');
              }}
              className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Quick Stats */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
        <h3 className="text-gray-900 dark:text-white mb-4">Report Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-1">Total Students</p>
            <p className="text-gray-900 dark:text-white text-2xl">32</p>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-1">Classes Conducted</p>
            <p className="text-gray-900 dark:text-white text-2xl">28</p>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-1">Avg Attendance</p>
            <p className="text-gray-900 dark:text-white text-2xl">87.5%</p>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-1">Avg Engagement</p>
            <p className="text-gray-900 dark:text-white text-2xl">83%</p>
          </div>
        </div>
      </div>
    </div>
  );
}
