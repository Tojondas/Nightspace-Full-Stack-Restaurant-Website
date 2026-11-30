import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import Preloader from './components/Preloader';
import CustomCursor from './components/CustomCursor';
import ScrollProgress from './components/ScrollProgress';
import { getAppMode, getPublicSiteUrl, isAdminRoute } from './config/appMode';
import {
  CATEGORIES as FALLBACK_CATEGORIES,
  EVENTS as FALLBACK_EVENTS,
  GALLERY_ITEMS as FALLBACK_GALLERY,
  MENU_ITEMS as FALLBACK_MENU,
} from './data/fallbackData';
import {
  checkBackendHealth,
  fetchCategories,
  fetchEvents,
  fetchGallery,
  fetchMenuItems,
} from './services/api';

const HomePage =
  import.meta.env.VITE_APP_MODE === 'admin' ? null : lazy(() => import('./pages/HomePage'));
const AdminPage =
  import.meta.env.VITE_APP_MODE === 'public' ? null : lazy(() => import('./pages/AdminPage'));

export default function App() {
  const appMode = getAppMode();
  const [view, setView] = useState(() => (isAdminRoute() ? 'admin' : 'home'));
  const [backendConnected, setBackendConnected] = useState(false);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [menuItems, setMenuItems] = useState(FALLBACK_MENU);
  const [events, setEvents] = useState(FALLBACK_EVENTS);
  const [gallery, setGallery] = useState(FALLBACK_GALLERY);

  const loadAll = useCallback(async () => {
    const [health, cats, menu, evs, gal] = await Promise.all([
      checkBackendHealth(),
      fetchCategories(FALLBACK_CATEGORIES),
      fetchMenuItems(FALLBACK_MENU),
      fetchEvents(FALLBACK_EVENTS),
      fetchGallery(FALLBACK_GALLERY),
    ]);
    setBackendConnected(health.connected);
    if (cats.data?.length) setCategories(cats.data);
    if (menu.data?.length) setMenuItems(menu.data);
    if (evs.data?.length) setEvents(evs.data);
    if (gal.data?.length) setGallery(gal.data);
  }, []);

  useEffect(() => {
    loadAll();
    const syncRoute = () => {
      setView(isAdminRoute() ? 'admin' : 'home');
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, [loadAll]);

  const backHome = () => {
    if (appMode === 'admin') {
      const publicUrl = getPublicSiteUrl();
      if (publicUrl && publicUrl !== '/') {
        window.location.href = publicUrl;
      }
      return;
    }
    window.history.pushState({}, '', '/');
    setView('home');
    window.scrollTo({ top: 0 });
  };

  const showAdmin = (view === 'admin' || HomePage === null) && AdminPage !== null;

  return (
    <>
      {!showAdmin && <Preloader />}
      {!showAdmin && <CustomCursor />}
      {!showAdmin && <ScrollProgress />}
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#060908] text-[#F6F3EB] flex items-center justify-center text-sm">
            Loading NIGHTSPACE...
          </div>
        }
      >
        {showAdmin ? (
          <AdminPage
            categories={categories}
            menuItems={menuItems}
            events={events}
            gallery={gallery}
            backendConnected={backendConnected}
            standaloneAdmin={appMode === 'admin'}
            onBackHome={backHome}
            onRefreshData={loadAll}
          />
        ) : (
          HomePage && (
            <HomePage
              categories={categories}
              menuItems={menuItems}
              events={events}
              gallery={gallery}
              backendConnected={backendConnected}
            />
          )
        )}
      </Suspense>
    </>
  );
}
