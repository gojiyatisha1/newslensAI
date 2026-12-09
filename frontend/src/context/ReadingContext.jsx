import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const ReadingContext = createContext();

export const ReadingProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [activeArticle, setActiveArticle] = useState(null);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [lastActivityTimestamp, setLastActivityTimestamp] = useState(Date.now());

  const timerRef = useRef(null);
  const idleTimerRef = useRef(null);
  const activeArticleRef = useRef(activeArticle);
  const sessionDurationRef = useRef(sessionDuration);

  activeArticleRef.current = activeArticle;
  sessionDurationRef.current = sessionDuration;

  // Track user activity & visibility
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsActive(!document.hidden);
    };

    const resetIdleTimer = () => {
      setIsActive(true);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      // Mark inactive after 45 seconds of no mouse/keyboard interaction
      idleTimerRef.current = setTimeout(() => {
        setIsActive(false);
      }, 45000);
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('mousemove', resetIdleTimer);
    window.addEventListener('keydown', resetIdleTimer);
    window.addEventListener('scroll', resetIdleTimer);
    window.addEventListener('touchstart', resetIdleTimer);

    resetIdleTimer();

    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('mousemove', resetIdleTimer);
      window.removeEventListener('keydown', resetIdleTimer);
      window.removeEventListener('scroll', resetIdleTimer);
      window.removeEventListener('touchstart', resetIdleTimer);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, []);

  // Tick reading timer when active
  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setSessionDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive]);

  const finishReadingArticle = useCallback(async () => {
    const article = activeArticleRef.current;
    const duration = sessionDurationRef.current;

    if (!article || duration < 3) {
      setActiveArticle(null);
      setSessionDuration(0);
      return;
    }

    if (isAuthenticated) {
      try {
        await api.post('/reading/finish', {
          articleId: article.id || article._id || article.url || article.title,
          articleTitle: article.title,
          publisher: article.publisher?.name || article.publisher || 'Indian News',
          category: article.category || 'General',
          durationSeconds: duration,
        });
        setLastActivityTimestamp(Date.now());
      } catch (err) {
        console.warn('Failed to record reading session:', err.message);
      }
    }

    setActiveArticle(null);
    setSessionDuration(0);
  }, [isAuthenticated]);

  const startReadingArticle = useCallback(
    (article) => {
      // If previous article was being read, finish it
      if (activeArticleRef.current && sessionDurationRef.current >= 3) {
        finishReadingArticle();
      }
      setActiveArticle(article);
      setSessionDuration(0);
    },
    [finishReadingArticle]
  );

  // Directly log an interaction (e.g. reading AI summary or previewing story)
  const recordQuickRead = useCallback(
    async (article, durationSeconds = 15) => {
      if (!article || !isAuthenticated) return;
      try {
        await api.post('/reading/finish', {
          articleId: article.id || article._id || article.url || article.title,
          articleTitle: article.title,
          publisher: article.publisher?.name || article.publisher || 'Indian News',
          category: article.category || 'General',
          durationSeconds: Math.max(3, durationSeconds),
        });
        setLastActivityTimestamp(Date.now());
      } catch (err) {
        console.warn('Failed to log quick read:', err.message);
      }
    },
    [isAuthenticated]
  );

  // Send pending reading on unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      const article = activeArticleRef.current;
      const duration = sessionDurationRef.current;
      if (article && duration >= 3 && isAuthenticated) {
        const payload = JSON.stringify({
          articleId: article.id || article._id || article.url || article.title,
          articleTitle: article.title,
          publisher: article.publisher?.name || article.publisher || 'Indian News',
          category: article.category || 'General',
          durationSeconds: duration,
        });
        const token = localStorage.getItem('token');
        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: 'application/json' });
          navigator.sendBeacon('/api/reading/finish', blob);
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isAuthenticated]);

  return (
    <ReadingContext.Provider
      value={{
        activeArticle,
        sessionDuration,
        isActive,
        lastActivityTimestamp,
        startReadingArticle,
        finishReadingArticle,
        recordQuickRead,
      }}
    >
      {children}
    </ReadingContext.Provider>
  );
};

export const useReading = () => useContext(ReadingContext);
