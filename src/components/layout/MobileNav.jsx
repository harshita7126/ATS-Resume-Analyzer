import { useState, useEffect, useCallback } from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Upload, FileText, Info, Menu, X, Sun, Moon } from 'lucide-react';
import { cn } from '../../utils/cn';
import logo from '../../../screenshots/logo.jpg';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Upload Resume', href: '/upload', icon: Upload },
  { name: 'Analysis', href: '/analysis', icon: FileText },
  { name: 'About', href: '/about', icon: Info },
];

export default function MobileNav({ theme, toggleTheme }) {
  const [isOpen, setIsOpen] = useState(false);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleClose = useCallback(() => setIsOpen(false), []);

  return (
    <>
      {/* Top bar with hamburger button */}
      <div className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between h-14 bg-background/80 backdrop-blur-lg border-b border-border px-4 md:hidden">
        <div className="flex items-center">
          <button
            onClick={() => setIsOpen(true)}
            className="flex items-center justify-center h-10 w-10 rounded-lg text-text-main hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            aria-label="Open navigation menu"
            aria-expanded={isOpen}
            aria-controls="mobile-nav-drawer"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="ml-3 flex items-center gap-2.5">
            <img 
              src={logo} 
              alt="ATS Resume Analyzer Logo" 
              className="h-9 w-9 rounded-lg object-cover shrink-0" 
            />
            <span className="text-base font-semibold text-text-main truncate max-w-[150px] xs:max-w-none leading-none">ATS Resume Analyzer</span>
          </div>
        </div>

        {/* Fixed Mobile Toggle Button with Zero Rotation */}
        <button
          onClick={toggleTheme}
          className="flex items-center justify-center h-10 w-10 rounded-lg text-text-muted hover:text-text-main hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none cursor-pointer"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5 text-amber-500" />
          ) : (
            <Moon className="h-5 w-5 text-slate-400" />
          )}
        </button>
      </div>

      {/* Backdrop overlay */}
      <div
        className={cn(
          'fixed inset-0 z-50 bg-black/40 backdrop-blur-sm transition-opacity duration-300 md:hidden',
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Slide-out drawer */}
      <div
        id="mobile-nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={cn(
          'fixed top-0 left-0 z-50 h-full w-72 max-w-[85vw] bg-surface border-r border-border shadow-2xl transition-transform duration-300 ease-out md:hidden',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Drawer header */}
        <div className="flex items-center justify-between px-4 py-5 border-b border-border">
          <div className="flex items-center gap-3">
            <img 
              src={logo} 
              alt="ATS Resume Analyzer Logo" 
              className="h-12 w-12 rounded-xl object-cover shrink-0" 
            />
            <span className="text-lg font-semibold text-text-main leading-tight">ATS Resume Analyzer</span>
          </div>
          <button
            onClick={handleClose}
            className="flex items-center justify-center h-9 w-9 rounded-lg text-text-muted hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex flex-col gap-1 px-3 py-4">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              end={item.href === '/'}
              onClick={handleClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] font-medium transition-colors',
                  isActive
                    ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300 shadow-sm'
                    : 'text-text-muted hover:bg-slate-100 hover:text-text-main dark:hover:bg-slate-800 active:bg-slate-200'
                )
              }
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {item.name}
            </NavLink>
          ))}
        </nav>
      </div>
    </>
  );
}