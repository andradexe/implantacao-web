import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F5F6F8]">
      <Header onToggleSidebar={() => setSidebarOpen((v) => !v)} />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="pt-14 lg:pl-60 min-h-screen">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-7 py-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
