import React, { useEffect, useState } from 'react';
import { CalendarCheck, LogOut, Menu, User, UserCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import NightspaceLogo from './NightspaceLogo';

const NAV_LINKS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'experiences', label: 'Experiences', href: '#experiences' },
  { id: 'drinks', label: 'Drinks', href: '#drinks' },
  { id: 'events', label: 'Events', href: '#events' },
  { id: 'gallery', label: 'Gallery', href: '#gallery' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

export default function Navbar({
  onNavigateSection,
  customer,
  customerBookings = [],
  onOpenAuthModal,
  onCustomerLogout,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(Boolean);
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: '-40% 0px -48% 0px', threshold: 0.01 }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  const handleLink = (e, href, id) => {
    e.preventDefault();
    if (id) setActiveId(id);
    setMobileOpen(false);
    onNavigateSection(href);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 px-3 sm:px-6 transition-all duration-300 ${
        scrolled ? 'pt-2.5' : 'pt-4 sm:pt-5'
      }`}
    >
      <div
        className={`mx-auto rounded-full border backdrop-blur-xl transition-all duration-300 flex items-center justify-between gap-3 ${
          scrolled
            ? 'max-w-6xl px-4 sm:px-6 py-2 bg-[#060908]/88 border-[#D8AA54]/38 shadow-[0_14px_40px_rgba(0,0,0,0.65)]'
            : 'max-w-7xl px-4 sm:px-7 py-2.5 sm:py-3 bg-[#081510]/68 border-[#D8AA54]/26 shadow-[0_10px_32px_rgba(0,0,0,0.45)]'
        }`}
      >
        <a
          href="#home"
          onClick={(e) => handleLink(e, '#home', 'home')}
          aria-label="NIGHTSPACE Home"
          className="group shrink-0 flex items-center"
        >
          <NightspaceLogo />
        </a>

        {/* Centered Navigation Links with Glowing Active Indicator */}
        <nav className="hidden lg:flex items-center justify-center gap-1 xl:gap-2">
          {NAV_LINKS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLink(e, item.href, item.id)}
                className={`relative whitespace-nowrap px-3.5 py-1.5 rounded-full text-[11px] xl:text-xs font-medium tracking-[0.16em] uppercase transition-all duration-300 inline-flex items-center gap-2 group ${
                  isActive
                    ? 'text-[#F4DF9B] bg-[#123127]/75 border border-[#D8AA54]/65 shadow-[0_0_18px_rgba(216,170,84,0.28)]'
                    : 'text-[#F6F3EB]/80 hover:text-[#F4DF9B] border border-transparent'
                }`}
              >
                {isActive && (
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#F4DF9B] shadow-[0_0_8px_#F4DF9B] shrink-0" />
                )}
                <span>{item.label}</span>
                {!isActive && (
                  <span className="absolute bottom-1 left-3.5 right-3.5 h-[1px] bg-gradient-to-r from-transparent via-[#D8AA54] to-transparent scale-x-0 group-hover:scale-x-100 transition-transform duration-300" />
                )}
              </a>
            );
          })}
        </nav>

        {/* Account Login / Logout & Reserve Actions */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {customer ? (
            <>
              <button
                type="button"
                onClick={() => onOpenAuthModal?.('login')}
                className="whitespace-nowrap px-3.5 py-2 rounded-full border border-[#F6F3EB]/20 hover:border-[#D8AA54]/60 bg-[#0D241C]/65 text-[11px] font-semibold tracking-wider text-[#F6F3EB] transition-colors inline-flex items-center gap-1.5"
                title="Account & Bookings"
              >
                <UserCheck className="w-3.5 h-3.5 text-[#D8AA54]" />
                <span>{String(customer.full_name || 'Guest').split(' ')[0]}</span>
                {customerBookings.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[#D8AA54] text-[#060908] text-[10px] font-bold">
                    {customerBookings.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => onCustomerLogout?.()}
                className="p-2 rounded-full border border-[#F6F3EB]/15 hover:border-red-400/50 bg-[#060908]/70 text-[#B8C2BC] hover:text-red-300 transition-colors"
                title="Log Out"
                aria-label="Log Out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuthModal?.('login')}
              className="whitespace-nowrap px-4 py-2 rounded-full border border-[#F6F3EB]/25 hover:border-[#D8AA54]/70 bg-[#060908]/70 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F6F3EB] hover:text-[#F4DF9B] transition-colors inline-flex items-center gap-1.5"
            >
              <User className="w-3.5 h-3.5 text-[#D8AA54]" />
              Login
            </button>
          )}
          <a
            href="#reserve"
            onClick={(e) => handleLink(e, '#reserve')}
            className="whitespace-nowrap px-4 xl:px-5 py-2 rounded-full border border-[#D8AA54]/70 bg-[#0D241C]/75 hover:bg-[#D8AA54] hover:text-[#060908] text-[11px] font-bold uppercase tracking-[0.16em] text-[#F4DF9B] transition-all duration-300 inline-flex items-center gap-2 shadow-[0_0_20px_rgba(216,170,84,0.16)] hover:shadow-[0_0_26px_rgba(216,170,84,0.45)]"
          >
            <CalendarCheck className="w-3.5 h-3.5" />
            Reserve Table
          </a>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden p-2 rounded-full border border-[#D8AA54]/35 bg-[#0D241C]/80 text-[#F4DF9B] hover:border-[#D8AA54] transition-colors"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="lg:hidden max-w-6xl mx-auto mt-2.5 rounded-2xl bg-[#07110D]/95 backdrop-blur-xl border border-[#D8AA54]/30 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-5 flex flex-col gap-2">
              {NAV_LINKS.map((item) => {
                const isActive = activeId === item.id;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleLink(e, item.href, item.id)}
                    className={`px-4 py-2.5 rounded-xl text-sm font-medium uppercase tracking-[0.18em] flex items-center gap-2.5 transition-colors ${
                      isActive
                        ? 'bg-[#123127]/85 border border-[#D8AA54]/50 text-[#F4DF9B]'
                        : 'text-[#F6F3EB]/85 hover:text-[#F4DF9B] hover:bg-[#0D241C]/50'
                    }`}
                  >
                    {isActive && <span className="w-1.5 h-1.5 rotate-45 bg-[#F4DF9B]" />}
                    {item.label}
                  </a>
                );
              })}
              <div className="pt-3 mt-2 border-t border-[#F6F3EB]/10 space-y-2">
                {customer ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onOpenAuthModal?.('login');
                      }}
                      className="py-2.5 px-3 rounded-full border border-[#D8AA54]/45 bg-[#0D241C] text-xs font-semibold text-[#F4DF9B] inline-flex items-center justify-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      {String(customer.full_name || 'Account').split(' ')[0]} ({customerBookings.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onCustomerLogout?.();
                      }}
                      className="py-2.5 px-3 rounded-full border border-[#F6F3EB]/15 text-xs font-semibold text-[#B8C2BC] hover:text-[#F6F3EB] inline-flex items-center justify-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Log Out
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onOpenAuthModal?.('login');
                      }}
                      className="py-2.5 px-3 rounded-full border border-[#F6F3EB]/25 text-xs font-bold uppercase tracking-wider text-[#F6F3EB] inline-flex items-center justify-center gap-1.5"
                    >
                      <User className="w-3.5 h-3.5 text-[#D8AA54]" />
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onOpenAuthModal?.('signup');
                      }}
                      className="py-2.5 px-3 rounded-full border border-[#D8AA54]/45 bg-[#0D241C] text-xs font-bold uppercase tracking-wider text-[#F4DF9B]"
                    >
                      Create Account
                    </button>
                  </div>
                )}
                <a
                  href="#reserve"
                  onClick={(e) => handleLink(e, '#reserve')}
                  className="btn-gold-metallic w-full text-center py-3 rounded-full font-bold uppercase tracking-[0.18em] text-xs inline-flex items-center justify-center gap-2"
                >
                  <CalendarCheck className="w-4 h-4" />
                  Reserve Table
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
