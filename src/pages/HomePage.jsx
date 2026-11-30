import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import MenuModal from '../components/MenuModal';
import EventEnquiryModal from '../components/EventEnquiryModal';
import CustomerAuthModal from '../components/CustomerAuthModal';
import HeroSection from '../sections/HeroSection';
import AboutSection from '../sections/AboutSection';
import ExperiencesSection from '../sections/ExperiencesSection';
import FunAnimationsSection from '../sections/FunAnimationsSection';
import MenuSection from '../sections/MenuSection';
import MusicDJSection from '../sections/MusicDJSection';
import EventsSection from '../sections/EventsSection';
import GallerySection from '../sections/GallerySection';
import ReservationSection from '../sections/ReservationSection';
import ContactSection from '../sections/ContactSection';
import { gsap, registerImageReveals, ScrollTrigger } from '../animations/scrollChoreography';
import { customerGetSession, customerLogout } from '../services/api';

export default function HomePage({
  categories,
  menuItems,
  events,
  gallery,
  backendConnected,
}) {
  const rootRef = useRef(null);
  const lenisRef = useRef(null);
  const [selectedMenuItem, setSelectedMenuItem] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [customer, setCustomer] = useState(null);
  const [customerBookings, setCustomerBookings] = useState([]);
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' });

  const refreshCustomerSession = useCallback(async () => {
    try {
      const res = await customerGetSession();
      if (res?.authenticated && res.customer) {
        setCustomer(res.customer);
        setCustomerBookings(res.bookings || []);
      } else {
        setCustomer(null);
        setCustomerBookings([]);
      }
    } catch {
      // Non-blocking
    }
  }, []);

  const handleCustomerLogout = useCallback(async () => {
    await customerLogout();
    setCustomer(null);
    setCustomerBookings([]);
  }, []);

  const openAuthModal = useCallback((mode = 'login') => {
    setAuthModal({ open: true, mode });
  }, []);

  useEffect(() => {
    refreshCustomerSession();
  }, [refreshCustomerSession]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);

    if (!mq.matches) {
      const lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenisRef.current = lenis;

      lenis.on('scroll', ScrollTrigger.update);
      const tick = (time) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      const cleanupReveals = registerImageReveals(rootRef.current);

      return () => {
        cleanupReveals();
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    }

    const cleanupReveals = registerImageReveals(rootRef.current);
    return () => cleanupReveals();
  }, []);

  const scrollToSection = (selector) => {
    if (selector === '#home') {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { duration: 1.0 });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    const el = document.querySelector(selector);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -72 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div ref={rootRef} className="relative bg-[#060908] text-[#F6F3EB]">
      <Navbar
        onNavigateSection={scrollToSection}
        customer={customer}
        customerBookings={customerBookings}
        onOpenAuthModal={openAuthModal}
        onCustomerLogout={handleCustomerLogout}
      />

      <main>
        <HeroSection onNavigateSection={scrollToSection} reducedMotion={reducedMotion} />
        <div className="gold-divider-sweep" />
        <AboutSection />
        <div className="gold-divider-sweep" />
        <ExperiencesSection onNavigateSection={scrollToSection} />
        <div className="gold-divider-sweep" />
        <FunAnimationsSection />
        <div className="gold-divider-sweep" />
        <MenuSection
          categories={categories}
          items={menuItems}
          onSelectMenuItem={(item) => setSelectedMenuItem(item)}
        />
        <div className="gold-divider-sweep" />
        <MusicDJSection />
        <div className="gold-divider-sweep" />
        <EventsSection events={events} onEnquireEvent={(ev) => setSelectedEvent(ev)} />
        <div className="gold-divider-sweep" />
        <GallerySection gallery={gallery} />
        <div className="gold-divider-sweep" />
        <ReservationSection
          customer={customer}
          myBookings={customerBookings}
          onOpenAuthModal={openAuthModal}
          onRefreshCustomerSession={refreshCustomerSession}
          onCustomerLogout={handleCustomerLogout}
        />
        <div className="gold-divider-sweep" />
        <ContactSection />
      </main>

      <Footer onNavigateSection={scrollToSection} />

      <MenuModal
        item={selectedMenuItem}
        onClose={() => setSelectedMenuItem(null)}
        onReserve={() => scrollToSection('#reserve')}
      />
      <EventEnquiryModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
      <CustomerAuthModal
        open={authModal.open}
        initialMode={authModal.mode}
        customer={customer}
        bookings={customerBookings}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onSuccess={refreshCustomerSession}
        onLogout={handleCustomerLogout}
        onGoToReserve={() => scrollToSection('#reserve')}
      />
    </div>
  );
}
