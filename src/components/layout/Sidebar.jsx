import { NavLink } from 'react-router-dom';
import { Home, Upload, FileText, Info, Sun, Moon } from 'lucide-react';
import { cn } from '../../utils/cn';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Upload Resume', href: '/upload', icon: Upload },
  { name: 'Analysis', href: '/analysis', icon: FileText },
];

export default function Sidebar({ theme, toggleTheme }) {
  return (
    <div className="flex h-full w-64 flex-col border-r border-border bg-surface px-4 py-6">
      <div className="mb-8 flex items-center gap-3 px-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-white font-bold">
          A
        </div>
        <span className="text-lg font-semibold text-text-main">ATS Resume Analyzer</span>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300'
                  : 'text-text-muted hover:bg-slate-100 hover:text-text-main dark:hover:bg-slate-800'
              )
            }
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {item.name}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-1">
        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors text-text-muted hover:bg-slate-100 hover:text-text-main dark:hover:bg-slate-800 cursor-pointer text-left w-full"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-5 w-5 shrink-0 text-amber-500 animate-[spin_8s_linear_infinite]" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="h-5 w-5 shrink-0 text-slate-500" />
              <span>Dark Mode</span>
            </>
          )}
        </button>

        <NavLink
          to="/about"
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300'
                : 'text-text-muted hover:bg-slate-100 hover:text-text-main dark:hover:bg-slate-800'
            )
          }
        >
          <Info className="h-5 w-5 shrink-0" />
          About
        </NavLink>
      </div>
    </div>
  );
}
