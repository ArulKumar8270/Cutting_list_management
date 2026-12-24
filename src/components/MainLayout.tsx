import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';

export const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar onMenuClick={() => setSidebarOpen(true)} />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="pt-20 px-4 sm:px-6 lg:px-8 lg:ml-64 transition-all duration-300">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* 👇 nested route children will render here */}
          <Outlet />
        </div>
      </main>
    </div>
  );
};
