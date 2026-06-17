import { NavLink } from 'react-router-dom';
import { Home, Upload, FileText, Info, Sun, Moon } from 'lucide-react';
import { cn } from '../../utils/cn';
import logo from '../../../screenshots/logo.jpg';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Upload Resume', href: '/upload', icon: Upload },
  { name: 'Analysis', href: '/analysis', icon: FileText },
];

export default function Sidebar({ theme, toggleTheme }) {
  return (
    <div className="flex h-full w-64 flex-col border-r border-border bg-surface px-4 py-6">
      <div className="mb-8 flex items-center gap-3 w-full pt-6 pl-5">
        <img 
          src={logo} 
          alt="ATS Resume Analyzer Logo" 
          className="h-12 w-12 rounded-xl object-cover shrink-0" 
        />
        <span className="text-lg font-semibold text-text-main leading-tight">ATS Resume Analyzer</span>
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
        {/* Fixed Theme Toggle Button with Clean Icons and Zero Rotation */}
        <button
          onClick={toggleTheme}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors text-text-muted hover:bg-slate-100 hover:text-text-main dark:hover:bg-slate-800 cursor-pointer text-left w-full"
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5 shrink-0 text-amber-500" />
          ) : (
            <Moon className="h-5 w-5 shrink-0 text-slate-500" />
          )}
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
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