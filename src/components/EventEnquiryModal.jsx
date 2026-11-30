import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { submitEnquiry } from '../services/api';

export default function EventEnquiryModal({ event, onClose }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!event) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [event, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await submitEnquiry({
        ...form,
        subject: `Event Enquiry: ${event.title}`,
        event_id: event.id,
      });
      setFeedback({ type: 'success', text: res.message });
      setForm({ name: '', email: '', phone: '', message: '' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {event && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] bg-[#040605]/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className="max-w-lg w-full rounded-2xl p-6 sm:p-8 bg-[#060908] border border-[#D8AA54]/35 shadow-2xl relative"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-5 right-5 p-2 rounded-full bg-[#0D241C] hover:bg-[#D8AA54] text-[#F6F3EB] hover:text-[#040605] transition-colors"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="text-xs uppercase tracking-[0.26em] text-[#D8AA54]">{event.category}</span>
            <h3 className="font-display text-2xl font-bold text-[#F6F3EB] mt-1 mb-2">{event.title}</h3>
            <div className="flex flex-wrap gap-4 text-xs text-[#B8C2BC] mb-5">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#D8AA54]" /> {event.event_date}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#D8AA54]" /> {event.event_time}
              </span>
            </div>

            {feedback && (
              <div
                className={`mb-4 p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                  feedback.type === 'success'
                    ? 'bg-[#0D241C] border-[#D8AA54]/45 text-[#F6F3EB]'
                    : 'bg-[#2b1a1a] border-red-400/40 text-red-200'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#D8AA54]" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <input
                type="text"
                required
                placeholder="Your Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-[#040605]/80 border border-[#F6F3EB]/15 text-sm text-[#F6F3EB] placeholder-[#B8C2BC]/55 focus:outline-none focus:border-[#D8AA54]"
              />
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-[#040605]/80 border border-[#F6F3EB]/15 text-sm text-[#F6F3EB] placeholder-[#B8C2BC]/55 focus:outline-none focus:border-[#D8AA54]"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-[#040605]/80 border border-[#F6F3EB]/15 text-sm text-[#F6F3EB] placeholder-[#B8C2BC]/55 focus:outline-none focus:border-[#D8AA54]"
                />
              </div>
              <textarea
                rows={3}
                required
                placeholder="Tell us about your group size, VIP booth interest, or celebration details..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-[#040605]/80 border border-[#F6F3EB]/15 text-sm text-[#F6F3EB] placeholder-[#B8C2BC]/55 focus:outline-none focus:border-[#D8AA54]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-full bg-[#D8AA54] hover:bg-[#F4DF9B] text-xs font-bold uppercase tracking-widest text-[#040605] transition-colors disabled:opacity-60"
              >
                {submitting ? 'Sending Enquiry...' : 'Send Demo Event Enquiry'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
