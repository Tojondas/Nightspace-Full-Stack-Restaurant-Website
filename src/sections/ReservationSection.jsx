import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CalendarCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Crown,
  GlassWater,
  KeyRound,
  Lock,
  LogOut,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { submitReservation } from '../services/api';

const INITIAL_FORM = {
  full_name: '',
  email: '',
  phone: '',
  reservation_date: '',
  reservation_time: '21:00',
  guests: '4',
  special_requests: '',
};

const TIME_SLOTS = ['19:30', '20:30', '21:00', '22:00', '23:00', '00:00'];

const INPUT_CLASS =
  'w-full px-4 py-3 rounded-xl bg-[#040605]/95 border border-[#184A39]/60 text-sm text-[#F6F3EB] placeholder-[#B8C2BC]/45 focus:outline-none focus:border-[#D8AA54] transition-colors disabled:opacity-50';

export default function ReservationSection({
  customer,
  myBookings = [],
  onOpenAuthModal,
  onRefreshCustomerSession,
  onCustomerLogout,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showBookings, setShowBookings] = useState(false);

  useEffect(() => {
    if (customer) {
      setForm((prev) => ({
        ...prev,
        full_name: customer.full_name || prev.full_name || '',
        phone: customer.phone || prev.phone || '',
        email: customer.email || prev.email || '',
      }));
    } else {
      setShowBookings(false);
      setForm(INITIAL_FORM);
    }
  }, [customer]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!customer) {
      setFeedback({
        type: 'error',
        text: 'Please sign in or create your NIGHTSPACE account with OTP before booking a table.',
      });
      onOpenAuthModal?.('login');
      return;
    }

    if (!form.full_name.trim() || !form.email.includes('@') || !form.reservation_date) {
      setFeedback({ type: 'error', text: 'Please fill in your name, valid email, and preferred date.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitReservation({
        ...form,
        guests: Number(form.guests),
      });
      setFeedback({ type: 'success', text: res.message });
      setForm({
        ...INITIAL_FORM,
        full_name: customer?.full_name || '',
        phone: customer?.phone || '',
        email: customer?.email || '',
      });
      if (onRefreshCustomerSession) await onRefreshCustomerSession();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reserve" className="relative py-24 sm:py-32 px-4 sm:px-6 overflow-hidden bg-[#040605]">
      {/* Subtle Atmospheric Texture */}
      <img
        src="/images/bg-lounge-texture.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none select-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#040605] via-transparent to-[#040605] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Showcase Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#184A39]/70 min-h-[420px] flex flex-col justify-between bg-[#060908]"
          >
            <img
              src="/images/exp-vip.jpg"
              alt="NIGHTSPACE Private Velvet VIP Lounge"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#040605] via-[#060908]/75 to-[#040605]/55" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#040605]/80 via-transparent to-transparent" />

            <div className="relative z-10 p-7 sm:p-9">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0D241C]/90 border border-[#D8AA54]/40 text-[10px] font-bold uppercase tracking-[0.26em] text-[#D8AA54]">
                <Crown className="w-3.5 h-3.5" />
                VIP &amp; Lounge Reservations
              </span>
              <h2 className="mt-5 font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-[1.06] text-[#F6F3EB]">
                RESERVE YOUR <span className="text-[#D8AA54]">NIGHTSPACE</span>
              </h2>
              <p className="mt-3 text-sm text-[#B8C2BC] max-w-sm leading-relaxed">
                Curated velvet booths, candlelit corners, and private salons tailored to your evening.
              </p>
            </div>

            <div className="relative z-10 p-7 sm:p-9 pt-0 space-y-2.5">
              {[
                { icon: Clock, text: 'Open Thu – Sun · 19:00 – 04:00' },
                { icon: GlassWater, text: 'Table-Side Bottle & Reserve Service' },
                { icon: Sparkles, text: 'Verify Phone via OTP to Track Bookings' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.text}
                    className="px-4 py-2.5 rounded-xl bg-[#0D241C]/80 backdrop-blur-md border border-[#F6F3EB]/12 flex items-center gap-3 text-xs text-[#F6F3EB]"
                  >
                    <Icon className="w-4 h-4 text-[#D8AA54] shrink-0" />
                    <span>{item.text}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Right Structured Reservation & Guest OTP Account Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.08 }}
            className="lg:col-span-7 rounded-2xl p-6 sm:p-9 bg-[#060908]/95 border border-[#184A39]/75 flex flex-col justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-5 border-b border-[#F6F3EB]/12">
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#F6F3EB]">Table Concierge Request</h3>
                  <p className="text-xs text-[#B8C2BC] mt-0.5">
                    {customer
                      ? `Signed in as ${customer.full_name} (${customer.phone})`
                      : 'Sign in or create an account with OTP to book your table.'}
                  </p>
                </div>

                {customer ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowBookings((v) => !v)}
                      className="px-3.5 py-1.5 rounded-full bg-[#0D241C] border border-[#D8AA54]/50 text-[11px] font-semibold text-[#F4DF9B] inline-flex items-center gap-1.5 hover:bg-[#123127] transition-colors"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      My Bookings ({myBookings.length})
                    </button>
                    <button
                      type="button"
                      onClick={onCustomerLogout}
                      className="px-3 py-1.5 rounded-full border border-[#F6F3EB]/15 text-[11px] text-[#B8C2BC] hover:text-[#F6F3EB] inline-flex items-center gap-1"
                    >
                      <LogOut className="w-3 h-3" /> Log Out
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenAuthModal?.('login')}
                      className="px-3.5 py-2 rounded-full bg-[#0D241C] border border-[#D8AA54]/55 hover:border-[#F4DF9B] text-[11px] font-bold uppercase tracking-wider text-[#F4DF9B] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAuthModal?.('signup')}
                      className="px-3.5 py-2 rounded-full bg-[#D8AA54] hover:bg-[#F4DF9B] text-[11px] font-bold uppercase tracking-wider text-[#040605] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Create Account
                    </button>
                  </div>
                )}
              </div>

              {/* Login Required Gate before Booking */}
              {!customer && (
                <div className="mb-6 p-5 rounded-xl bg-[#0D241C]/65 border border-[#D8AA54]/45 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3 max-w-md">
                    <Lock className="w-5 h-5 text-[#D8AA54] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-bold uppercase tracking-widest text-[#F4DF9B]">
                        Account Verification Required
                      </div>
                      <p className="text-xs text-[#B8C2BC] mt-1 leading-relaxed">
                        Sign in or create a guest account via 6-digit OTP sent to your email before submitting a reservation.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenAuthModal?.('login')}
                    className="btn-gold-metallic px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider shrink-0"
                  >
                    Sign In / Create Account
                  </button>
                </div>
              )}

              {/* Guest Bookings Drawer */}
              {customer && showBookings && (
                <div className="mb-6 p-4 rounded-xl bg-[#0D241C]/55 border border-[#D8AA54]/30 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-widest text-[#D8AA54]">
                    Your Recent Reservations ({myBookings.length})
                  </div>
                  {myBookings.length === 0 ? (
                    <p className="text-xs text-[#B8C2BC]">No bookings yet — submit the form below to book your table.</p>
                  ) : (
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {myBookings.map((bk) => (
                        <div
                          key={bk.id}
                          className="px-3.5 py-2.5 rounded-lg bg-[#040605]/85 border border-[#F6F3EB]/10 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[#F6F3EB]">{bk.reservation_date}</span>
                            <span className="text-[#B8C2BC]"> @ {bk.reservation_time} · {bk.guests} Guests</span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#0D241C] border border-[#D8AA54]/40 text-[10px] uppercase tracking-wider text-[#F4DF9B]">
                            {bk.status === 'reviewed' || bk.status === 'confirmed'
                              ? 'Confirmed'
                              : bk.status === 'archived' || bk.status === 'cancelled'
                              ? 'Cancelled'
                              : bk.status === 'rejected'
                              ? 'Rejected'
                              : bk.status || 'Pending'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {feedback && (
                <div
                  className={`mb-6 p-4 rounded-xl border text-sm flex items-start gap-3 ${
                    feedback.type === 'success'
                      ? 'bg-[#0D241C] border-[#D8AA54]/50 text-[#F6F3EB]'
                      : 'bg-[#2b1a1a] border-red-400/40 text-red-200'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#D8AA54]" />
                  ) : (
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-widest text-[#B8C2BC] mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Alex Mercer"
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-widest text-[#B8C2BC] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="alex@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-widest text-[#B8C2BC] mb-1.5">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-widest text-[#B8C2BC] mb-1.5">
                      Party Size *
                    </label>
                    <select
                      value={form.guests}
                      onChange={(e) => setForm({ ...form, guests: e.target.value })}
                      className={INPUT_CLASS}
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-12 gap-4 items-end">
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-semibold uppercase tracking-widest text-[#B8C2BC] mb-1.5">
                      Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={form.reservation_date}
                      onChange={(e) => setForm({ ...form, reservation_date: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="sm:col-span-7">
                    <label className="block text-[11px] font-semibold uppercase tracking-widest text-[#B8C2BC] mb-1.5">
                      Preferred Seating Time *
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {TIME_SLOTS.map((slot) => {
                        const active = form.reservation_time === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setForm({ ...form, reservation_time: slot })}
                            className={`py-2.5 rounded-lg text-xs font-semibold transition-colors border ${
                              active
                                ? 'bg-[#D8AA54] border-[#D8AA54] text-[#040605]'
                                : 'bg-[#0D241C]/60 border-[#184A39]/60 text-[#F6F3EB] hover:border-[#D8AA54]/70'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-widest text-[#B8C2BC] mb-1.5">
                    Special Requests
                  </label>
                  <textarea
                    rows={3}
                    placeholder="VIP booth near DJ booth, celebration table, mocktail pairings..."
                    value={form.special_requests}
                    onChange={(e) => setForm({ ...form, special_requests: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                  <div className="text-xs text-[#B8C2BC] inline-flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#D8AA54]" />
                    Direct concierge review for your preferred evening
                  </div>
                  <button
                    type={customer ? 'submit' : 'button'}
                    disabled={submitting}
                    onClick={!customer ? () => onOpenAuthModal?.('login') : undefined}
                    className="btn-gold-metallic w-full sm:w-auto px-9 py-3.5 rounded-full text-xs font-bold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2.5 disabled:opacity-60"
                  >
                    {customer ? <CalendarCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    {!customer
                      ? 'Sign In to Book'
                      : submitting
                      ? 'Sending Request...'
                      : 'Request Table'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
