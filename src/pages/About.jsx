/**
 * About.jsx — Application information and developer details page.
 * 
 * Cleanup changes:
 * - Renamed exported function from "Settings" to "About" for consistency
 *   (the route imports it as "About", and the sidebar labels it "About")
 * - Removed "FastAPI" from the "Built With" section since this is a
 *   client-side-only React application with no Python backend.
 */
import { Settings as SettingsIcon, Code, User, Info, Link } from 'lucide-react';

export default function About() {
  return (
    <div className="mx-auto max-w-[1400px] w-full py-8 px-4 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-text-main flex items-center gap-3">
          <SettingsIcon className="h-8 w-8 text-primary-600" />
          About
        </h1>
        <p className="text-text-muted max-w-2xl text-lg">
          Application information and developer details.
        </p>
      </div>

      <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden max-w-3xl">
        <div className="p-6 sm:p-8 space-y-8">

          <div className="flex items-start gap-4">
            <div className="p-3 bg-surface rounded-xl text-text-muted">
              <Info className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-main uppercase tracking-wider mb-1">
                Version
              </h3>
              <p className="text-text-muted text-lg">1.0.0</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl text-indigo-600 dark:text-indigo-400">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-main uppercase tracking-wider mb-1">
                Developer
              </h3>
              <p className="text-text-muted text-lg">Harshita Labba</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="p-3 bg-surface rounded-xl text-text-muted">
              <Link className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-main uppercase tracking-wider mb-1">
                GitHub
              </h3>
              <a
                href="https://github.com/harshita7126"
                target="_blank"
                rel="noreferrer"
                className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 hover:underline transition-colors text-lg font-medium"
              >
                github.com/harshita7126
              </a>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl text-emerald-600 dark:text-emerald-400">
              <Code className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-main uppercase tracking-wider mb-1">
                Built With
              </h3>

              <div className="flex flex-wrap gap-2 mt-2">
                <span className="px-3 py-1 bg-surface text-text-muted rounded-lg text-sm font-medium border border-border">
                  React
                </span>

                <span className="px-3 py-1 bg-surface text-text-muted rounded-lg text-sm font-medium border border-border">
                  Gemini AI
                </span>

                <span className="px-3 py-1 bg-surface text-text-muted rounded-lg text-sm font-medium border border-border">
                  Tailwind CSS
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}