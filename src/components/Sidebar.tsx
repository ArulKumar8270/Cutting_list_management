import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  History, 
  CircleUserRound, 
  Settings,
  X
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}
import { useAuth } from '../context/AuthContext'; // Add this if using context

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const location = useLocation();
  const { subscriptionData } = useAuth(); // Get user from context


  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
    { icon: LayoutDashboard, label: 'Optimizer', path: '/OptimizerPage' },
    { icon: CircleUserRound, label: 'Profile', path: '/settings' },
    { icon: Settings, label: 'Subscription', path: '/subscriptionPage' },
  ];

  return (
    <>
      {/* Overlay - only shown on mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <div 
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } transition-transform duration-300 ease-in-out`}
      >
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-semibold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
            Menu
          </h2>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-gray-100 rounded-full lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="p-4">
          <ul className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`flex items-center space-x-3 p-3 rounded-lg transition-all duration-200 ${
                      isActive 
                        ? 'bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700' 
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                    onClick={() => window.innerWidth < 1024 && onClose()}
                  >
                    <Icon className={`h-5 w-5 ${isActive ? 'text-indigo-600' : ''}`} />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        {/* Subscription Status Bar */}
        <div className="absolute bottom-0 left-0 w-full p-4 bg-indigo-50 border-t border-indigo-200 text-center">
          <span className="text-sm font-semibold text-indigo-700">
            Subscription Status: {subscriptionData?.status}
          </span>
        </div>
      </div>
    </>
  );
};