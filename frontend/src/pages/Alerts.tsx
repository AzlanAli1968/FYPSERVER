import { Smartphone, AlertCircle, Volume2, UserX, Eye, Clock } from 'lucide-react';
import IllustrationPlaceholder from '../components/IllustrationPlaceholder';

interface Alert {
  id: number;
  title: string;
  description: string;
  timestamp: string;
  severity: 'high' | 'medium' | 'low';
  type: 'phone' | 'attention' | 'noise' | 'unknown' | 'general';
}

export default function Alerts() {
  const alerts: Alert[] = [
    {
      id: 1,
      title: 'Phone Detected',
      description: 'Student in Row 3, Seat 5 using mobile phone',
      timestamp: '2 mins ago',
      severity: 'high',
      type: 'phone',
    },
    {
      id: 2,
      title: 'Low Attention Detected',
      description: 'Multiple students showing signs of low engagement',
      timestamp: '5 mins ago',
      severity: 'medium',
      type: 'attention',
    },
    {
      id: 3,
      title: 'Noise Level Too High',
      description: 'Classroom noise exceeded 75 dB threshold',
      timestamp: '12 mins ago',
      severity: 'medium',
      type: 'noise',
    },
    {
      id: 4,
      title: 'Unknown Person Detected',
      description: 'Unrecognized face detected in classroom',
      timestamp: '18 mins ago',
      severity: 'high',
      type: 'unknown',
    },
    {
      id: 5,
      title: 'Student Looking Away',
      description: 'Emma Johnson not facing forward for extended period',
      timestamp: '25 mins ago',
      severity: 'low',
      type: 'attention',
    },
    {
      id: 6,
      title: 'Multiple Phone Usage',
      description: '3 students detected using phones simultaneously',
      timestamp: '32 mins ago',
      severity: 'high',
      type: 'phone',
    },
    {
      id: 7,
      title: 'Attention Drop',
      description: 'Class average attention dropped below 70%',
      timestamp: '45 mins ago',
      severity: 'medium',
      type: 'attention',
    },
    {
      id: 8,
      title: 'Prolonged Inactivity',
      description: 'Noah Brown showing no movement for 10 minutes',
      timestamp: '1 hour ago',
      severity: 'low',
      type: 'general',
    },
  ];

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'phone':
        return <Smartphone className="w-5 h-5" />;
      case 'attention':
        return <Eye className="w-5 h-5" />;
      case 'noise':
        return <Volume2 className="w-5 h-5" />;
      case 'unknown':
        return <UserX className="w-5 h-5" />;
      default:
        return <AlertCircle className="w-5 h-5" />;
    }
  };

  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'medium':
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'low':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      default:
        return '';
    }
  };

  const getAlertBorderColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'border-l-red-500';
      case 'medium':
        return 'border-l-yellow-500';
      case 'low':
        return 'border-l-blue-500';
      default:
        return 'border-l-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex-1">
            <h2 className="text-gray-900 dark:text-white text-2xl mb-2">
              Alerts & Notifications
            </h2>
            <p className="text-gray-500 dark:text-gray-400">
              Real-time alerts for classroom activities and concerns
            </p>
          </div>
          <IllustrationPlaceholder
            width="w-48"
            height="h-48"
            text="Alerts Illustration Placeholder – Add Later"
            borderColor="border-red-400"
            textColor="text-red-500"
          />
        </div>
      </div>

      {/* Alert Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">High Priority</p>
              <h3 className="text-red-700 dark:text-red-400 text-3xl">3</h3>
            </div>
            <div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">Medium Priority</p>
              <h3 className="text-yellow-700 dark:text-yellow-400 text-3xl">3</h3>
            </div>
            <div className="w-12 h-12 bg-yellow-500 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">Low Priority</p>
              <h3 className="text-blue-700 dark:text-blue-400 text-3xl">2</h3>
            </div>
            <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Alerts List */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-gray-900 dark:text-white">Recent Alerts</h3>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`p-6 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border-l-4 ${getAlertBorderColor(
                alert.severity
              )}`}
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    alert.severity === 'high'
                      ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                      : alert.severity === 'medium'
                      ? 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400'
                      : 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                  }`}
                >
                  {getAlertIcon(alert.type)}
                </div>

                {/* Content */}
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <h4 className="text-gray-900 dark:text-white">{alert.title}</h4>
                    <span
                      className={`px-3 py-1 rounded-full text-xs whitespace-nowrap ${getSeverityStyles(
                        alert.severity
                      )}`}
                    >
                      {alert.severity.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                    {alert.description}
                  </p>
                  <div className="flex items-center gap-2 text-gray-500 dark:text-gray-500 text-sm">
                    <Clock className="w-4 h-4" />
                    <span>{alert.timestamp}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm cursor-pointer">
                    View
                  </button>
                  <button className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors text-sm cursor-pointer">
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}