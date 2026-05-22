import { useState } from 'react';
import { User, Save, Bell, Shield, Palette } from 'lucide-react';

export default function Settings() {
  const [attentionThreshold, setAttentionThreshold] = useState(70);
  const [noiseThreshold, setNoiseThreshold] = useState(75);
  const [phoneAlertEnabled, setPhoneAlertEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
        <h2 className="text-gray-900 dark:text-white text-2xl mb-2">Settings</h2>
        <p className="text-gray-500 dark:text-gray-400">
          Configure your classroom monitoring preferences
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Section */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <User className="w-5 h-5 text-blue-600" />
              <h3 className="text-gray-900 dark:text-white">Profile Information</h3>
            </div>

            {/* Profile Avatar */}
            <div className="flex flex-col items-center mb-6">
              <div className="w-20 h-20 rounded-full border-2 border-dashed border-gray-500 flex items-center justify-center text-xs text-gray-500 dark:text-gray-400 mb-3">
                <User className="w-12 h-12" />
              </div>
              <button className="text-blue-600 dark:text-blue-400 text-sm hover:underline">
                Change Photo
              </button>
            </div>

            {/* Profile Fields */}
            <div className="space-y-4">
              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  defaultValue="Prof. James Anderson"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  Email
                </label>
                <input
                  type="email"
                  defaultValue="j.anderson@university.edu"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  Department
                </label>
                <input
                  type="text"
                  defaultValue="Computer Science"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  defaultValue="+1 (555) 123-4567"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Main Settings */}
        <div className="lg:col-span-2 space-y-6">
          {/* Alert Thresholds */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <Bell className="w-5 h-5 text-orange-600" />
              <h3 className="text-gray-900 dark:text-white">Alert Thresholds</h3>
            </div>

            <div className="space-y-6">
              {/* Attention Threshold */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-gray-700 dark:text-gray-300">
                    Attention Threshold
                  </label>
                  <span className="text-blue-600 dark:text-blue-400">
                    {attentionThreshold}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={attentionThreshold}
                  onChange={(e) => setAttentionThreshold(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                  Alert when class attention drops below this level
                </p>
              </div>

              {/* Noise Threshold */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-gray-700 dark:text-gray-300">
                    Noise Level Threshold
                  </label>
                  <span className="text-orange-600 dark:text-orange-400">
                    {noiseThreshold} dB
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={noiseThreshold}
                  onChange={(e) => setNoiseThreshold(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-orange-600"
                />
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                  Alert when classroom noise exceeds this level
                </p>
              </div>

              {/* Toggle Switches */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-700 dark:text-gray-300">Phone Detection Alerts</p>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                      Get notified when phones are detected
                    </p>
                  </div>
                  <button
                    onClick={() => setPhoneAlertEnabled(!phoneAlertEnabled)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      phoneAlertEnabled ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        phoneAlertEnabled ? 'translate-x-6' : ''
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-700 dark:text-gray-300">Email Notifications</p>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                      Receive alert summaries via email
                    </p>
                  </div>
                  <button
                    onClick={() => setEmailNotifications(!emailNotifications)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      emailNotifications ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        emailNotifications ? 'translate-x-6' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Class Configuration */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="w-5 h-5 text-green-600" />
              <h3 className="text-gray-900 dark:text-white">Class Configuration</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  Class Name
                </label>
                <input
                  type="text"
                  defaultValue="Advanced Machine Learning"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  Class Code
                </label>
                <input
                  type="text"
                  defaultValue="CS-401"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  Semester
                </label>
                <select className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none">
                  <option>Fall 2025</option>
                  <option>Spring 2025</option>
                  <option>Summer 2025</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  Total Students
                </label>
                <input
                  type="number"
                  defaultValue="32"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none"
                />
              </div>
            </div>
          </div>

          {/* System Preferences */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <Palette className="w-5 h-5 text-purple-600" />
              <h3 className="text-gray-900 dark:text-white">System Preferences</h3>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  Language
                </label>
                <select className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none">
                  <option>English</option>
                  <option>Spanish</option>
                  <option>French</option>
                  <option>German</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  Timezone
                </label>
                <select className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none">
                  <option>UTC-5 (Eastern Time)</option>
                  <option>UTC-6 (Central Time)</option>
                  <option>UTC-7 (Mountain Time)</option>
                  <option>UTC-8 (Pacific Time)</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  Date Format
                </label>
                <select className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white outline-none">
                  <option>MM/DD/YYYY</option>
                  <option>DD/MM/YYYY</option>
                  <option>YYYY-MM-DD</option>
                </select>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg hover:shadow-xl cursor-pointer">
              <Save className="w-5 h-5" />
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}