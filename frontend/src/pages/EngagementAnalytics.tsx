import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { Eye, Smartphone, Volume2, Brain } from 'lucide-react';
import IllustrationPlaceholder from '../components/IllustrationPlaceholder';

export default function EngagementAnalytics() {
  const attentionData = [
    { time: '9:00', attention: 85 },
    { time: '9:15', attention: 88 },
    { time: '9:30', attention: 82 },
    { time: '9:45', attention: 75 },
    { time: '10:00', attention: 92 },
    { time: '10:15', attention: 87 },
    { time: '10:30', attention: 90 },
    { time: '10:45', attention: 83 },
  ];

  const eyePoseData = [
    { category: 'Looking Forward', count: 245 },
    { category: 'Looking Down', count: 89 },
    { category: 'Looking Left', count: 34 },
    { category: 'Looking Right', count: 28 },
  ];

  const phoneDetectionData = [
    { hour: '9-10', detections: 3 },
    { hour: '10-11', detections: 7 },
    { hour: '11-12', detections: 5 },
    { hour: '12-1', detections: 2 },
  ];

  const noiseLevelData = [
    { time: '9:00', level: 45 },
    { time: '9:30', level: 52 },
    { time: '10:00', level: 38 },
    { time: '10:30', level: 68 },
    { time: '11:00', level: 55 },
    { time: '11:30', level: 42 },
  ];

  const engagementHeatmap = [
    { student: 'Row 1', zone1: 95, zone2: 88, zone3: 92 },
    { student: 'Row 2', zone1: 82, zone2: 90, zone3: 85 },
    { student: 'Row 3', zone1: 78, zone2: 75, zone3: 80 },
    { student: 'Row 4', zone1: 88, zone2: 85, zone3: 87 },
  ];

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex-1">
            <h2 className="text-gray-900 dark:text-white text-2xl mb-2">
              Engagement Analytics
            </h2>
            <p className="text-gray-500 dark:text-gray-400">
              Deep insights into student attention and engagement patterns
            </p>
          </div>
          <IllustrationPlaceholder
            width="w-48"
            height="h-32"
            text="Analytics Illustration"
            borderColor="border-purple-400"
            textColor="text-purple-500"
          />
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                Avg Attention
              </p>
              <h3 className="text-blue-700 dark:text-blue-400 text-3xl">85%</h3>
            </div>
            <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
              <Eye className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                Phone Detections
              </p>
              <h3 className="text-purple-700 dark:text-purple-400 text-3xl">17</h3>
            </div>
            <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center">
              <Smartphone className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                Avg Noise Level
              </p>
              <h3 className="text-orange-700 dark:text-orange-400 text-3xl">48 dB</h3>
            </div>
            <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center">
              <Volume2 className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                Engagement Score
              </p>
              <h3 className="text-green-700 dark:text-green-400 text-3xl">A-</h3>
            </div>
            <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center">
              <Brain className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attention Timeline */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
          <h3 className="text-gray-900 dark:text-white mb-4">Attention Timeline</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={attentionData}>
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
              <Area
                type="monotone"
                dataKey="attention"
                stroke="#3B82F6"
                fill="#3B82F6"
                fillOpacity={0.2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Eye/Head Pose Analysis */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
          <h3 className="text-gray-900 dark:text-white mb-4">Eye/Head Pose Analysis</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={eyePoseData} layout="horizontal">
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
              <XAxis type="number" stroke="#6B7280" />
              <YAxis dataKey="category" type="category" stroke="#6B7280" width={120} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
              <Bar dataKey="count" fill="#10B981" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Phone Detections */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
          <h3 className="text-gray-900 dark:text-white mb-4">
            Mobile Phone Detections (Hourly)
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={phoneDetectionData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
              <XAxis dataKey="hour" stroke="#6B7280" />
              <YAxis stroke="#6B7280" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1F2937',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
              <Bar dataKey="detections" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Noise Levels */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
          <h3 className="text-gray-900 dark:text-white mb-4">Noise Levels</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={noiseLevelData}>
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
              <Line
                type="monotone"
                dataKey="level"
                stroke="#F59E0B"
                strokeWidth={3}
                dot={{ fill: '#F59E0B', r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Engagement Heatmap */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
        <h3 className="text-gray-900 dark:text-white mb-4">Engagement Heatmap by Seating</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={engagementHeatmap}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
            <XAxis dataKey="student" stroke="#6B7280" />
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
            <Bar dataKey="zone1" fill="#3B82F6" radius={[8, 8, 0, 0]} />
            <Bar dataKey="zone2" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
            <Bar dataKey="zone3" fill="#EC4899" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
