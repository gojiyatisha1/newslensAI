import React from 'react';
import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ReadingProvider } from './context/ReadingContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';

import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { LiveNewsPage } from './pages/LiveNewsPage';
import { ComparePage } from './pages/ComparePage';
import { ArticleDetailPage } from './pages/ArticleDetailPage';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { SavedArticlesPage } from './pages/SavedArticlesPage';
import { SearchPage } from './pages/SearchPage';
import { ProfilePage } from './pages/ProfilePage';
import { AuthPage } from './pages/AuthPage';

// Dynamic wrapper that forces ExplorePage to remount cleanly whenever category changes
const CategoryRouteWrapper = () => {
  const { category } = useParams();
  return <ExplorePage key={category || 'all'} categoryParam={category} />;
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ReadingProvider>
          <BrowserRouter>
            <div className="flex flex-col min-h-screen bg-gray-50 dark:bg-[#09090e] text-gray-900 dark:text-gray-100 transition-colors duration-200">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/explore" element={<ExplorePage key="all" categoryParam="all" />} />
                  <Route path="/category/:category" element={<CategoryRouteWrapper />} />
                  <Route path="/live" element={<LiveNewsPage />} />
                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/article/:id" element={<ArticleDetailPage />} />
                  <Route path="/ai-assistant" element={<AIAssistantPage />} />
                  <Route
                    path="/saved"
                    element={
                      <ProtectedRoute>
                        <SavedArticlesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/search" element={<SearchPage />} />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/auth" element={<AuthPage />} />
                </Routes>
              </main>
              <Footer />
            </div>
          </BrowserRouter>
        </ReadingProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
