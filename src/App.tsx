import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { DataProvider } from './context/DataContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { GalleryPage } from './pages/GalleryPage';
import { BlogListPage } from './pages/BlogListPage';
import { BlogPostPage } from './pages/BlogPostPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { AdminPage } from './pages/AdminPage';

function PublicShell({ children }: { children: React.ReactNode }) {
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <DataProvider>
        <BrowserRouter>
          <Routes>
            {/* Dedicated Protected Admin Route (not exposed in public nav) */}
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/admin/*" element={<AdminPage />} />

            {/* Public Pages */}
            <Route
              path="/"
              element={
                <PublicShell>
                  <HomePage />
                </PublicShell>
              }
            />
            <Route
              path="/about"
              element={
                <PublicShell>
                  <AboutPage />
                </PublicShell>
              }
            />
            <Route
              path="/gallery"
              element={
                <PublicShell>
                  <GalleryPage />
                </PublicShell>
              }
            />
            <Route
              path="/blog"
              element={
                <PublicShell>
                  <BlogListPage />
                </PublicShell>
              }
            />
            <Route
              path="/blog/:slug"
              element={
                <PublicShell>
                  <BlogPostPage />
                </PublicShell>
              }
            />
            <Route
              path="/contact"
              element={
                <PublicShell>
                  <ContactPage />
                </PublicShell>
              }
            />
            <Route
              path="/privacy"
              element={
                <PublicShell>
                  <PrivacyPolicyPage />
                </PublicShell>
              }
            />
            <Route
              path="*"
              element={
                <PublicShell>
                  <NotFoundPage />
                </PublicShell>
              }
            />
          </Routes>
        </BrowserRouter>
      </DataProvider>
    </ErrorBoundary>
  );
}
