import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { trackEvent, checkAndUpdateStreak } from '../../utils/analytics';

export function Layout() {
  const location = useLocation();

  // Track app load / first access streak
  useEffect(() => {
    checkAndUpdateStreak();
  }, []);

  // Track screen views
  useEffect(() => {
    trackEvent('usage', 'screen_view', undefined, undefined, { screen: location.pathname });
  }, [location]);

  // Track general clicks on buttons, select elements, links, etc.
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      
      // Look for clickable elements (buttons, links, select options)
      const clickable = target.closest('button, a, select, input[type="submit"]');
      if (clickable) {
        const text = clickable.textContent?.trim().slice(0, 30) || (clickable as HTMLInputElement).value || clickable.getAttribute('aria-label') || clickable.tagName;
        trackEvent('usage', 'feature_click', undefined, undefined, { 
          element: clickable.tagName.toLowerCase(), 
          text,
          screen: location.pathname 
        });
      }
    };

    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [location]);

  return (
    <div className="min-h-screen flex text-white font-sans relative z-10">
      <div className="bg-overlay"></div>
      <Sidebar />
      <main className="flex-1 ml-64 p-8 relative z-10 h-screen overflow-y-auto overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}
