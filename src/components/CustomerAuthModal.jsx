import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarCheck,
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import {
  customerSendPhoneOtp,
  customerVerifyPhoneOtp,
  getRememberedProfileByPhone,
} from '../services/api';

const INPUT_CLASS =
  'w-full px-4 py-3 rounded-xl bg-[#040605]/95 border border-[#184A39]/70 text-sm text-[#F6F3EB] placeholder-[#B8C2BC]/45 focus:outline-none focus:border-[#D8AA54] transition-colors';

export default function CustomerAuthModal({
  open,
  initialMode = 'login',
  customer,
  bookings = [],
  onClose,
  onSuccess,
  onLogout,
  onGoToReserve,
}) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup'
  const [step, setStep] = useState('send'); // 'send' | 'verify'
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [otpToken, setOtpToken] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    otp: '',
  });

  useEffect(() => {
    if (open) {
      setMode(initialMode === 'signup' ? 'signup' : 'login');
      setStep('send');
      setNotice(null);
      setOtpToken('');
    }
  }, [open, initialMode]);

  const handlePhoneChange = (nextPhone) => {
    const remembered = getRememberedProfileByPhone(nextPhone);
    setForm((prev) => ({
      ...prev,
      phone: nextPhone,
      email: remembered?.email && !prev.email ? remembered.email : prev.email,
      fullName: remembered?.fullName && !prev.fullName ? remembered.fullName : prev.fullName,
    }));
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setNotice(null);
    setLoading(true);
    try {
      const res = await customerSendPhoneOtp({
        mode,
        phone: form.phone,
        fullName: form.fullName,
        email: form.email,
      });
      setOtpToken(res.otpToken || '');
      setStep('verify');
      setNotice({ type: 'success', text: res.message });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setNotice(null);
    setLoading(true);
    try {
      const res = await customerVerifyPhoneOtp({
        phone: form.phone,
        otp: form.otp,
        fullName: form.fullName,
        email: form.email,
        otpToken,
      });
      setStep('send');
      setOtpToken('');
      setForm({ fullName: '', phone: '', email: '', otp: '' });
      setNotice(null);
      if (onSuccess) await onSuccess(res.customer);
      onClose();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl bg-[#07110D] border border-[#D8AA54]/45 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            <div className="px-6 py-5 border-b border-[#D8AA54]/20 flex items-center justify-between bg-[#040605]/70">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#D8AA54]">
                  NIGHTSPACE Member Concierge
                </div>
                <h3 className="font-display text-xl font-bold text-[#F6F3EB] mt-0.5">
                  {customer
                    ? 'Your Guest Account'
                    : mode === 'signup'
                    ? 'Create Guest Account'
                    : 'Sign In with OTP'}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full bg-[#0D241C] border border-[#F6F3EB]/15 text-[#B8C2BC] hover:text-[#F6F3EB]"
                aria-label="Close account modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6">
              {customer ? (
                <div className="space-y-5">
                  <div className="p-4 rounded-xl bg-[#0D241C]/75 border border-[#D8AA54]/35 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-lg font-bold text-[#F6F3EB]">{customer.full_name}</span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#040605] border border-[#D8AA54]/40 text-[10px] font-semibold uppercase tracking-wider text-[#F4DF9B]">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </span>
                    </div>
                    <div className="text-xs text-[#B8C2BC] flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-[#D8AA54]" />
                      {customer.phone}
                    </div>
                    {customer.email && (
                      <div className="text-xs text-[#B8C2BC] flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-[#D8AA54]" />
                        {customer.email}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-widest text-[#D8AA54]">
                      My Table Bookings ({bookings.length})
                    </div>
                    {bookings.length === 0 ? (
                      <p className="text-xs text-[#B8C2BC] p-3 rounded-xl bg-[#040605]/70 border border-[#F6F3EB]/10">
                        No table reservations yet. Use Reserve Table to book your evening.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                        {bookings.map((bk) => (
                          <div
                            key={bk.id}
                            className="px-3.5 py-2.5 rounded-xl bg-[#040605]/85 border border-[#F6F3EB]/10 flex items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-semibold text-[#F6F3EB]">{bk.reservation_date}</span>
                              <span className="text-[#B8C2BC]"> · {bk.reservation_time} · {bk.guests} Guests</span>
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

                  <div className="flex items-center gap-3 pt-1">
                    {onGoToReserve && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onGoToReserve();
                        }}
                        className="btn-gold-metallic flex-1 py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
                      >
                        <CalendarCheck className="w-3.5 h-3.5" />
                        Reserve Table
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await onLogout();
                        onClose();
                      }}
                      className="px-4 py-2.5 rounded-xl bg-[#181f1c] hover:bg-red-950/60 border border-[#F6F3EB]/15 hover:border-red-400/40 text-xs font-semibold text-[#F6F3EB] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Log Out
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Sign In / Create Account Switcher */}
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#040605] border border-[#184A39]/60">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setStep('send');
                        setNotice(null);
                      }}
                      className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-all ${
                        mode === 'login'
                          ? 'bg-[#D8AA54] text-[#040605]'
                          : 'text-[#B8C2BC] hover:text-[#F6F3EB]'
                      }`}
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signup');
                        setStep('send');
                        setNotice(null);
                      }}
                      className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-all ${
                        mode === 'signup'
                          ? 'bg-[#D8AA54] text-[#040605]'
                          : 'text-[#B8C2BC] hover:text-[#F6F3EB]'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Create Account
                    </button>
                  </div>

                  {notice && (
                    <div
                      className={`p-3 rounded-xl text-xs border flex items-start gap-2 ${
                        notice.type === 'success'
                          ? 'bg-[#0D241C]/90 border-[#D8AA54]/50 text-[#F4DF9B]'
                          : 'bg-[#2b1a1a] border-red-400/40 text-red-200'
                      }`}
                    >
                      {notice.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#D8AA54]" />}
                      <span>{notice.text}</span>
                    </div>
                  )}

                  {step === 'send' ? (
                    <form onSubmit={handleSendOtp} className="space-y-3.5">
                      {mode === 'signup' && (
                        <div>
                          <label className="block text-[10px] uppercase tracking-widest text-[#B8C2BC] mb-1">
                            Full Name *
                          </label>
                          <div className="relative">
                            <User className="w-4 h-4 text-[#D8AA54]/70 absolute left-3.5 top-3.5" />
                            <input
                              type="text"
                              required
                              placeholder="Your Full Name"
                              value={form.fullName}
                              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                              className={`${INPUT_CLASS} pl-10`}
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[#B8C2BC] mb-1">
                          Phone Number (+Country Code) *
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-[#D8AA54]/70 absolute left-3.5 top-3.5" />
                          <input
                            type="tel"
                            required
                            placeholder="+919007773712"
                            value={form.phone}
                            onChange={(e) => handlePhoneChange(e.target.value)}
                            className={`${INPUT_CLASS} pl-10`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[#B8C2BC] mb-1">
                          Email Address (for 6-Digit OTP) *
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-[#D8AA54]/70 absolute left-3.5 top-3.5" />
                          <input
                            type="email"
                            required
                            placeholder="you@gmail.com"
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            className={`${INPUT_CLASS} pl-10`}
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-gold-metallic w-full py-3 rounded-xl text-xs font-bold uppercase tracking-[0.16em] disabled:opacity-60"
                      >
                        {loading
                          ? 'Sending Verification Code...'
                          : mode === 'signup'
                          ? 'Create Account & Send OTP'
                          : 'Send Login OTP'}
                      </button>

                      <p className="text-[11px] text-center text-[#B8C2BC]/75">
                        {mode === 'login' ? (
                          <>
                            New to NIGHTSPACE?{' '}
                            <button
                              type="button"
                              onClick={() => {
                                setMode('signup');
                                setNotice(null);
                              }}
                              className="text-[#D8AA54] font-semibold hover:underline"
                            >
                              Create an Account
                            </button>
                          </>
                        ) : (
                          <>
                            Already have an account?{' '}
                            <button
                              type="button"
                              onClick={() => {
                                setMode('login');
                                setNotice(null);
                              }}
                              className="text-[#D8AA54] font-semibold hover:underline"
                            >
                              Sign In
                            </button>
                          </>
                        )}
                      </p>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[10px] uppercase tracking-widest text-[#B8C2BC]">
                            6-Digit OTP for {form.phone}
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setStep('send');
                              setNotice(null);
                            }}
                            className="text-[11px] text-[#D8AA54] hover:underline"
                          >
                            Edit Details
                          </button>
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          required
                          autoFocus
                          placeholder="Enter 6-digit OTP from email"
                          value={form.otp}
                          onChange={(e) => setForm({ ...form, otp: e.target.value })}
                          className={`${INPUT_CLASS} text-center tracking-[0.35em] font-semibold`}
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-gold-metallic w-full py-3 rounded-xl text-xs font-bold uppercase tracking-[0.16em] disabled:opacity-60"
                      >
                        {loading ? 'Verifying...' : mode === 'signup' ? 'Verify & Create Account' : 'Verify & Sign In'}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
