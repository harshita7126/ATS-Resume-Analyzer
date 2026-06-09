import { Outlet } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import MobileNav from '../components/layout/MobileNav';
import { useTheme } from '../hooks/useTheme';

export default function MainLayout() {
  const [theme, toggleTheme] = useTheme();

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* Desktop Sidebar — hidden below md (768px) */}
      <aside className="hidden md:block">
        <Sidebar theme={theme} toggleTheme={toggleTheme} />
      </aside>

      {/* Mobile Navigation — visible only below md (768px) */}
      <MobileNav theme={theme} toggleTheme={toggleTheme} />

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto pt-14 md:pt-0">
        <div className="mx-auto max-w-5xl p-6 lg:p-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
