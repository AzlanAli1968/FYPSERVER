import { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  gradient: string;
  iconColor: string;
  trend?: ReactNode;
}

export default function StatCard({ title, value, icon: Icon, gradient, iconColor, trend }: StatCardProps) {
  return (
    <div className={`bg-gradient-to-br ${gradient} rounded-xl p-6 shadow-sm hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 cursor-pointer`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-gray-600 dark:text-gray-300 text-sm mb-2">{title}</p>
          <h3 className="text-gray-900 dark:text-white text-3xl mb-1">{value}</h3>
          {trend && <div className="text-sm">{trend}</div>}
        </div>
        <div className={`w-12 h-12 rounded-xl ${iconColor} flex items-center justify-center`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}