/**
 * App.jsx — Root application component with routing.
 * 
 * ROUTING FIX: Uses HashRouter instead of BrowserRouter.
 * 
 * Why HashRouter?
 * BrowserRouter relies on the server returning index.html for ALL routes
 * (e.g., /upload, /analysis, /about). On static hosting (GitHub Pages, S3,
 * basic Netlify/Vercel without rewrite rules), refreshing on /upload returns
 * a 404 because there's no /upload/index.html file — causing a blank screen.
 * 
 * HashRouter uses URL fragments (e.g., /#/upload) which the server ignores,
 * so index.html is always served. Page refreshes work on ALL hosting platforms
 * without any server configuration.
 * 
 * CATCH-ALL ROUTE: Unknown paths (e.g., /#/nonexistent) redirect to Home
 * instead of showing a blank page.
 */
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import Upload from './pages/Upload';
import Analysis from './pages/Analysis';
import About from './pages/About';

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route path="upload" element={<Upload />} />
          <Route path="analysis" element={<Analysis />} />
          <Route path="about" element={<About />} />
          {/* Catch-all: redirect unknown routes to Home instead of blank screen */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

export default App;
