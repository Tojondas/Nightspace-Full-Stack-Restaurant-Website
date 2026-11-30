import React, { useState } from 'react';
import { MapPin, Phone, Mail, Clock, Instagram, Music, CheckCircle2, AlertCircle, Send, ExternalLink } from 'lucide-react';
import { submitEnquiry } from '../services/api';

const MAP_EMBED_URL =
  import.meta.env.VITE_GOOGLE_MAP_EMBED_URL ||
  'https://www.google.com/maps?q=40.7580,-73.9855&hl=en&z=15&output=embed';
const MAP_OPEN_URL =
  import.meta.env.VITE_GOOGLE_MAP_LINK || 'https://www.google.com/maps?q=40.7580,-73.9855';

export default function ContactSection() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await submitEnquiry(form);
      setFeedback({ type: 'success', text: res.message });
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="relative py-24 sm:py-32 px-4 sm:px-6 bg-[#060908]">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-10 items-stretch">
          {/* Contact Details */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.32em] text-[#D8AA54]">
                Find the Sanctuary
              </span>
              <h2 className="mt-2 font-display text-4xl font-bold text-[#F6F3EB]">
                CONNECT WITH <span className="text-[#D8AA54]">NIGHTSPACE</span>
              </h2>
            </div>

            <div className="space-y-4">
              {[
                { icon: MapPin, label: 'Address', value: '777 Obsidian Avenue, Metro Quarter, 10019' },
                { icon: Phone, label: 'Concierge Line', value: '+1 (555) 010-7788' },
                { icon: Mail, label: 'Email', value: 'concierge@nightspace.bar' },
                { icon: Clock, label: 'Opening Hours', value: 'Thu – Sun · 19:00 – 04:00 (Closed Mon–Wed)' },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.label} className="p-4 rounded-2xl bg-[#0D241C]/75 border border-[#F6F3EB]/12 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#060908] border border-[#D8AA54]/35 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-[#D8AA54]" />
                    </div>
                    <div>
                      <div className="text-[11px] uppercase tracking-widest text-[#B8C2BC]/80">{row.label}</div>
                      <div className="text-sm font-medium text-[#F6F3EB] mt-0.5">{row.value}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#contact"
                className="px-4 py-2.5 rounded-full bg-[#0D241C] border border-[#F6F3EB]/15 hover:border-[#D8AA54] text-xs uppercase tracking-widest inline-flex items-center gap-2 text-[#F6F3EB] hover:text-[#D8AA54] transition-colors"
              >
                <Instagram className="w-4 h-4" /> @nightspace.lounge
              </a>
              <a
                href="#music"
                className="px-4 py-2.5 rounded-full bg-[#0D241C] border border-[#F6F3EB]/15 hover:border-[#D8AA54] text-xs uppercase tracking-widest inline-flex items-center gap-2 text-[#F6F3EB] hover:text-[#D8AA54] transition-colors"
              >
                <Music className="w-4 h-4" /> Nightspace Radio
              </a>
            </div>
          </div>

          {/* Contact Enquiry Form */}
          <div className="lg:col-span-7 rounded-2xl p-6 sm:p-10 bg-[#0D241C]/70 border border-[#F6F3EB]/14 flex flex-col justify-between">
            <h3 className="font-display text-2xl font-bold text-[#F6F3EB] mb-2">Direct Concierge Enquiry</h3>
            <p className="text-sm text-[#B8C2BC] mb-6">
              Have questions about private buyouts, press collaborations, or DJ bookings? Send a message below.
            </p>

            {feedback && (
              <div
                className={`mb-5 p-4 rounded-xl border text-sm flex items-start gap-2.5 ${
                  feedback.type === 'success'
                    ? 'bg-[#060908] border-[#D8AA54]/45 text-[#F6F3EB]'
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

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-4 py-3.5 rounded-xl bg-[#040605] border border-[#F6F3EB]/15 text-sm text-[#F6F3EB] placeholder-[#B8C2BC]/50 focus:outline-none focus:border-[#D8AA54]"
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-4 py-3.5 rounded-xl bg-[#040605] border border-[#F6F3EB]/15 text-sm text-[#F6F3EB] placeholder-[#B8C2BC]/50 focus:outline-none focus:border-[#D8AA54]"
                />
              </div>

              <input
                type="text"
                required
                placeholder="Subject (e.g., Private Event / VIP Lounge / Press)"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full px-4 py-3.5 rounded-xl bg-[#040605] border border-[#F6F3EB]/15 text-sm text-[#F6F3EB] placeholder-[#B8C2BC]/50 focus:outline-none focus:border-[#D8AA54]"
              />

              <textarea
                rows={5}
                required
                placeholder="Write your enquiry..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full px-4 py-3.5 rounded-xl bg-[#040605] border border-[#F6F3EB]/15 text-sm text-[#F6F3EB] placeholder-[#B8C2BC]/50 focus:outline-none focus:border-[#D8AA54]"
              />

              <button
                type="submit"
                disabled={submitting}
                className="px-8 py-4 rounded-full bg-[#D8AA54] hover:bg-[#F4DF9B] text-xs font-bold uppercase tracking-[0.18em] text-[#040605] inline-flex items-center gap-2.5 transition-colors disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Sending Message...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>

        {/* Interactive Google Maps Location */}
        <div className="mt-10 rounded-2xl overflow-hidden border border-[#184A39]/75 bg-[#040605]">
          <div className="px-5 py-3.5 bg-[#0D241C] border-b border-[#184A39]/60 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-semibold text-[#F6F3EB] inline-flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#D8AA54]" />
              NIGHTSPACE Flagship Atrium · Private Valet &amp; Rooftop
            </div>
            <a
              href={MAP_OPEN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-1.5 rounded-full bg-[#D8AA54] hover:bg-[#F4DF9B] text-[11px] font-bold uppercase tracking-wider text-[#040605] inline-flex items-center gap-1.5 transition-colors"
            >
              Open Google Maps
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <iframe
            title="NIGHTSPACE Bar & Lounge Location Map"
            src={MAP_EMBED_URL}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="w-full h-72 sm:h-80 border-0 block"
          />
        </div>
      </div>
    </section>
  );
}
