import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Crown,
  Database,
  Edit3,
  Eye,
  GlassWater,
  Hourglass,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import NightspaceLogo from '../components/NightspaceLogo';
import ImageDropZone from '../components/ImageDropZone';
import {
  adminCreateEvent,
  adminCreateGalleryItem,
  adminCreateMenuItem,
  adminDeleteEnquiry,
  adminDeleteEvent,
  adminDeleteGalleryItem,
  adminDeleteMenuItem,
  adminDeleteReservation,
  adminGetCustomers,
  adminGetEnquiries,
  adminGetReservations,
  adminLogin,
  adminLoginWithGoogle,
  adminLogout,
  adminSendGuestNotification,
  adminSession,
  adminUpdateEnquiry,
  adminUpdateEvent,
  adminUpdateGalleryItem,
  adminUpdateMenuItem,
  adminUpdateReservation,
  subscribeAdminAuth,
} from '../services/api';

const EMPTY_MENU = {
  id: null,
  category_id: 1,
  name: '',
  price: '',
  description: '',
  image_url: '/images/drink-nebula-martini.jpg',
  badge: 'House Special',
  ingredients: '',
  taste_profile: '',
  is_featured: true,
  is_available: true,
};

const EMPTY_EVENT = {
  id: null,
  title: '',
  event_date: '',
  event_time: '22:00 - 03:00',
  category: 'Weekend DJ Night',
  dj_or_act: '',
  description: '',
  image_url: '/images/exp-dj-nights.jpg',
  status: 'upcoming',
};

const EMPTY_GALLERY = {
  id: null,
  title: '',
  category: 'Interiors',
  image_url: '',
  caption: '',
  price: '',
  aspect_ratio: 'square',
};

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl bg-[#050C09]/95 border border-[#D8AA54]/25 text-sm text-[#F6F3EB] placeholder-[#8E9D95] focus:outline-none focus:border-[#20D890] focus:ring-2 focus:ring-[#20D890]/20 transition-colors';

function getStatusKey(status) {
  const s = String(status || 'pending').toLowerCase();
  if (s === 'reviewed' || s === 'confirmed') return 'confirmed';
  if (s === 'rejected') return 'rejected';
  if (s === 'archived' || s === 'cancelled') return 'cancelled';
  return 'pending';
}

function getStatusLabel(status) {
  const k = getStatusKey(status);
  if (k === 'confirmed') return 'Confirmed';
  if (k === 'rejected') return 'Rejected';
  if (k === 'cancelled') return 'Cancelled';
  return 'Pending';
}

function getGuestInitials(name) {
  const parts = String(name || 'Guest')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'NS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AdminPage({
  categories,
  menuItems,
  events,
  gallery,
  backendConnected,
  standaloneAdmin = false,
  onBackHome,
  onRefreshData,
}) {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [tab, setTab] = useState('dashboard');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [autoEmailGuest, setAutoEmailGuest] = useState(true);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [statusMsg, setStatusMsg] = useState(null);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [clockNow, setClockNow] = useState(() => new Date());

  const [reservations, setReservations] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [menuForm, setMenuForm] = useState({ ...EMPTY_MENU, category_id: categories[0]?.id || 1 });
  const [eventForm, setEventForm] = useState(EMPTY_EVENT);
  const [galleryForm, setGalleryForm] = useState(EMPTY_GALLERY);

  useEffect(() => {
    const timer = setInterval(() => setClockNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const loadProtectedData = async () => {
    const [resList, enqList, custList] = await Promise.all([
      adminGetReservations(),
      adminGetEnquiries(),
      adminGetCustomers().catch(() => ({ data: [] })),
    ]);
    setReservations(resList.data || []);
    setEnquiries(enqList.data || []);
    setCustomers(custList.data || []);
  };

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get('error_description') || params.get('error');
    if (oauthErr) {
      setStatusMsg({ type: 'error', text: oauthErr });
    }

    (async () => {
      try {
        const res = await adminSession();
        if (!active) return;
        if (res.deniedEmail) {
          setAdmin(null);
          setStatusMsg({
            type: 'error',
            text: `Access denied: ${res.deniedEmail} is not an authorized NIGHTSPACE administrator.`,
          });
        } else if (res.authenticated) {
          setAdmin(res.admin);
          await loadProtectedData();
        }
      } catch (err) {
        if (active) setStatusMsg({ type: 'error', text: err.message });
      } finally {
        if (active) setChecking(false);
      }
    })();

    const unsubscribe = subscribeAdminAuth(async ({ authenticated, admin: nextAdmin, deniedEmail, error }) => {
      if (!active) return;
      if (deniedEmail) {
        setAdmin(null);
        setReservations([]);
        setEnquiries([]);
        setStatusMsg({
          type: 'error',
          text: `Access denied: ${deniedEmail} is not listed as an active admin in Supabase public.admins.`,
        });
        return;
      }
      if (error) {
        setStatusMsg({ type: 'error', text: error });
        return;
      }
      if (authenticated && nextAdmin) {
        setAdmin(nextAdmin);
        await loadProtectedData();
      } else {
        setAdmin(null);
        setReservations([]);
        setEnquiries([]);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const notify = (text, type = 'success', action = null) => setStatusMsg({ type, text, action });

  const handleReservationStatus = async (reservation, nextStatus, forceSend = false) => {
    const labelMap = {
      pending: 'Pending',
      reviewed: 'Confirmed',
      confirmed: 'Confirmed',
      archived: 'Cancelled',
      cancelled: 'Cancelled',
      rejected: 'Rejected',
    };
    try {
      if (reservation.status !== nextStatus) {
        await adminUpdateReservation(reservation.id, nextStatus);
        await loadProtectedData();
      }
      if (!autoEmailGuest && !forceSend) {
        notify(`Reservation marked ${labelMap[nextStatus] || nextStatus}.`);
        return;
      }

      const emailRes = await adminSendGuestNotification({
        kind: 'reservation',
        reservationId: reservation.id,
        toEmail: reservation.email,
        guestName: reservation.full_name,
        phone: reservation.phone,
        requests: reservation.special_requests,
        date: reservation.reservation_date,
        time: reservation.reservation_time,
        guests: reservation.guests,
        status: nextStatus,
      });

      if (emailRes.sent) {
        notify(`Reservation marked ${labelMap[nextStatus] || nextStatus} & email sent to ${reservation.email}.`);
      } else {
        notify(
          `Reservation marked ${labelMap[nextStatus] || nextStatus}. Email not sent: ${emailRes.message}`,
          emailRes.configured ? 'error' : 'success',
          emailRes.mailtoUrl ? { label: 'Send via Email App', href: emailRes.mailtoUrl } : null
        );
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleReservationNotification = async (reservation) => {
    try {
      const emailRes = await adminSendGuestNotification({
        kind: 'reservation',
        reservationId: reservation.id,
        toEmail: reservation.email,
        guestName: reservation.full_name,
        phone: reservation.phone,
        requests: reservation.special_requests,
        date: reservation.reservation_date,
        time: reservation.reservation_time,
        guests: reservation.guests,
        status: reservation.status,
      });
      if (emailRes.sent) {
        notify(`Booking status email sent to ${reservation.email}.`);
      } else {
        notify(
          `Email not sent: ${emailRes.message}`,
          emailRes.configured ? 'error' : 'success',
          emailRes.mailtoUrl ? { label: 'Send via Email App', href: emailRes.mailtoUrl } : null
        );
      }
      setSelectedReservation(null);
    } catch (err) {
      notify(err.message, 'error');
      setSelectedReservation(null);
    }
  };

  const handleReservationDelete = async (reservation) => {
    try {
      let emailRes = null;
      if (autoEmailGuest && reservation.email) {
        emailRes = await adminSendGuestNotification({
          kind: 'reservation',
          reservationId: reservation.id,
          toEmail: reservation.email,
          guestName: reservation.full_name,
          phone: reservation.phone,
          requests: reservation.special_requests,
          date: reservation.reservation_date,
          time: reservation.reservation_time,
          guests: reservation.guests,
          status: 'cancelled',
        });
      }
      await adminDeleteReservation(reservation.id);
      await loadProtectedData();
      if (emailRes?.sent) {
        notify(`Reservation cancelled, email sent to ${reservation.email}, and record deleted.`);
      } else if (emailRes) {
        notify(
          `Reservation deleted. Email not sent: ${emailRes.message}`,
          emailRes.configured ? 'error' : 'success',
          emailRes.mailtoUrl ? { label: 'Send Cancellation Email', href: emailRes.mailtoUrl } : null
        );
      } else {
        notify('Reservation deleted.');
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleEnquiryStatus = async (enq, nextStatus, forceSend = false) => {
    try {
      if (enq.status !== nextStatus) {
        await adminUpdateEnquiry(enq.id, nextStatus);
        await loadProtectedData();
      }
      if (!autoEmailGuest && !forceSend) {
        notify(`Enquiry marked ${nextStatus}.`);
        return;
      }
      const emailRes = await adminSendGuestNotification({
        kind: 'enquiry',
        enquiryId: enq.id,
        toEmail: enq.email,
        guestName: enq.name,
        subject: enq.subject,
        status: nextStatus,
      });
      if (emailRes.sent) {
        notify(`Enquiry marked ${nextStatus} & email sent to ${enq.email}.`);
      } else {
        notify(
          `Enquiry marked ${nextStatus}. Email not sent: ${emailRes.message}`,
          emailRes.configured ? 'error' : 'success',
          emailRes.mailtoUrl ? { label: 'Reply via Email App', href: emailRes.mailtoUrl } : null
        );
      }
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleGoogleLogin = async () => {
    setStatusMsg(null);
    setSubmitting(true);
    try {
      await adminLoginWithGoogle();
    } catch (err) {
      notify(err.message, 'error');
      setSubmitting(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setStatusMsg(null);
    setSubmitting(true);
    try {
      const res = await adminLogin(loginForm.email, loginForm.password);
      setAdmin(res.admin);
      setLoginForm({ email: '', password: '' });
      await loadProtectedData();
      notify(res.message);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await adminLogout();
      setAdmin(null);
      setReservations([]);
      setEnquiries([]);
      setCustomers([]);
      setSidebarOpen(false);
      notify('Signed out of NIGHTSPACE Control Deck.');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const q = searchQuery.trim().toLowerCase();

  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      const matchesStatus = statusFilter === 'all' || getStatusKey(r.status) === statusFilter;
      const matchesSearch =
        !q ||
        r.full_name?.toLowerCase().includes(q) ||
        r.email?.toLowerCase().includes(q) ||
        r.phone?.toLowerCase().includes(q) ||
        r.special_requests?.toLowerCase().includes(q) ||
        r.status?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [reservations, q, statusFilter]);

  const filteredMenu = useMemo(
    () =>
      menuItems.filter(
        (m) =>
          !q ||
          m.name?.toLowerCase().includes(q) ||
          m.category_name?.toLowerCase().includes(q)
      ),
    [menuItems, q]
  );

  const filteredEvents = useMemo(
    () =>
      events.filter(
        (ev) =>
          !q ||
          ev.title?.toLowerCase().includes(q) ||
          ev.category?.toLowerCase().includes(q)
      ),
    [events, q]
  );

  const filteredGallery = useMemo(
    () =>
      gallery.filter(
        (g) =>
          !q ||
          g.title?.toLowerCase().includes(q) ||
          g.category?.toLowerCase().includes(q)
      ),
    [gallery, q]
  );

  const filteredEnquiries = useMemo(
    () =>
      enquiries.filter(
        (enq) =>
          !q ||
          enq.name?.toLowerCase().includes(q) ||
          enq.subject?.toLowerCase().includes(q) ||
          enq.message?.toLowerCase().includes(q)
      ),
    [enquiries, q]
  );

  const filteredCustomers = useMemo(
    () =>
      customers.filter(
        (c) =>
          !q ||
          c.full_name?.toLowerCase().includes(q) ||
          c.phone?.toLowerCase().includes(q) ||
          c.email?.toLowerCase().includes(q)
      ),
    [customers, q]
  );

  const getCustomerBookings = (cust) => {
    const custDigits = String(cust.phone || '').replace(/\D/g, '').slice(-10);
    const custEmail = String(cust.email || '').trim().toLowerCase();
    return reservations.filter((r) => {
      const rDigits = String(r.phone || '').replace(/\D/g, '').slice(-10);
      const rEmail = String(r.email || '').trim().toLowerCase();
      return (custDigits && rDigits && custDigits === rDigits) || (custEmail && rEmail && custEmail === rEmail);
    });
  };

  // Real-time Supabase KPI metrics
  const todayKey = `${clockNow.getFullYear()}-${String(clockNow.getMonth() + 1).padStart(2, '0')}-${String(
    clockNow.getDate()
  ).padStart(2, '0')}`;
  const pendingCount = reservations.filter((r) => getStatusKey(r.status) === 'pending').length;
  const confirmedCount = reservations.filter((r) => getStatusKey(r.status) === 'confirmed').length;
  const cancelledCount = reservations.filter((r) => getStatusKey(r.status) === 'cancelled').length;
  const rejectedCount = reservations.filter((r) => getStatusKey(r.status) === 'rejected').length;
  const todayBookingsCount = reservations.filter((r) => r.reservation_date === todayKey).length;
  const activeGuestCount = new Set(
    reservations
      .filter((r) => !['cancelled', 'rejected'].includes(getStatusKey(r.status)))
      .map((r) => String(r.email || r.phone || r.id).trim().toLowerCase())
      .filter(Boolean)
  ).size;

  const dashboardStats = [
    {
      label: 'Total Reservations',
      value: reservations.length,
      note: 'Live Supabase bookings',
      icon: GlassWater,
      glow: 'glow-emerald',
      iconColor: 'text-[#20D890]',
      filter: 'all',
    },
    {
      label: 'Active Guests',
      value: activeGuestCount,
      note: 'Verified active profiles',
      icon: Users,
      glow: 'glow-blue',
      iconColor: 'text-sky-400',
      filter: 'confirmed',
    },
    {
      label: "Today's Bookings",
      value: todayBookingsCount,
      note: 'Scheduled tonight',
      icon: Star,
      glow: 'glow-gold',
      iconColor: 'text-[#D8AA54]',
      filter: 'all',
    },
    {
      label: 'Confirmed',
      value: confirmedCount,
      note: 'Approved & emailed',
      icon: CheckCircle2,
      glow: 'glow-emerald',
      iconColor: 'text-[#34D399]',
      filter: 'confirmed',
    },
    {
      label: 'Pending',
      value: pendingCount,
      note: 'Awaiting concierge',
      icon: Hourglass,
      glow: 'glow-gold',
      iconColor: 'text-[#F4DF9B]',
      filter: 'pending',
    },
    {
      label: 'Cancelled',
      value: cancelledCount,
      note: rejectedCount ? `+ ${rejectedCount} declined` : 'Released tables',
      icon: XCircle,
      glow: 'glow-crimson',
      iconColor: 'text-rose-400',
      filter: 'cancelled',
    },
  ];

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'reservations', label: 'Reservations', icon: CalendarDays, count: reservations.length },
    { id: 'menu', label: 'Menus', icon: GlassWater },
    { id: 'events', label: 'Events', icon: Star },
    { id: 'gallery', label: 'Gallery', icon: ImageIcon },
    { id: 'users', label: 'Users', icon: Users, count: customers.length || undefined },
    { id: 'enquiries', label: 'Enquiries', icon: MessageSquare, count: enquiries.length },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const sectionMeta = {
    dashboard: {
      title: 'Reservations Management',
      subtitle: 'Manage all table reservations, VIP guests, and automated notifications',
      icon: CalendarDays,
    },
    reservations: {
      title: 'Reservations Management',
      subtitle: 'Confirm, cancel, reject, inspect details, and notify guests automatically',
      icon: CalendarDays,
    },
    menu: {
      title: 'Menus & Signature Drinks',
      subtitle: 'Curate cocktails, spirits, bites, pricing, and photography',
      icon: GlassWater,
    },
    events: {
      title: 'Nightlife Events & DJ Sets',
      subtitle: 'Publish upcoming DJ lineups, velvet room nights, and special showcases',
      icon: Star,
    },
    gallery: {
      title: 'Lounge Visual Gallery',
      subtitle: 'Upload bottle pours, VIP salon photos, and gallery scenes',
      icon: ImageIcon,
    },
    users: {
      title: 'Registered Guest Accounts',
      subtitle: 'Phone & email OTP verified members and linked table history',
      icon: Users,
    },
    enquiries: {
      title: 'Direct Concierge Enquiries',
      subtitle: 'Reply, resolve, and notify private event & VIP lounge leads',
      icon: MessageSquare,
    },
    settings: {
      title: 'Control Deck Settings',
      subtitle: 'Email delivery toggles, Supabase connectivity, and lounge profile',
      icon: Settings,
    },
  };

  const currentMeta = sectionMeta[tab] || sectionMeta.dashboard;
  const MetaIcon = currentMeta.icon;
  const formattedDate = clockNow.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = clockNow.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const renderReservationsTable = () => (
    <div className="admin-glass-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#D8AA54]/15">
        <div className="flex items-center gap-2.5 text-xs text-[#CFDAD4]">
          <span className="w-6 h-6 rounded-full bg-[#20D890]/15 border border-[#20D890]/45 flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5 text-[#20D890]" />
          </span>
          <span>
            Updating status:{' '}
            <strong className="text-[#F6F3EB]">Confirmed / Cancelled / Rejected</strong> requests are automatically
            notified to guests via email.
          </span>
        </div>

        <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#F4DF9B] cursor-pointer select-none px-3.5 py-2 rounded-full bg-[#06120D] border border-[#20D890]/35 hover:border-[#20D890]/65 transition-colors">
          <input
            type="checkbox"
            checked={autoEmailGuest}
            onChange={(e) => setAutoEmailGuest(e.target.checked)}
            className="w-4 h-4 accent-[#20D890] rounded cursor-pointer"
          />
          Auto-send Email Confirmation
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[900px]">
          <thead className="text-[11px] font-bold uppercase tracking-widest text-[#93A69C] border-b border-[#D8AA54]/20">
            <tr>
              <th className="py-3 px-3">Guest</th>
              <th className="py-3 px-3">Date &amp; Time</th>
              <th className="py-3 px-3">Guests</th>
              <th className="py-3 px-3">Requests</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3 text-right">Quick Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D8AA54]/12">
            {filteredReservations.map((r) => {
              const sKey = getStatusKey(r.status);
              return (
                <tr key={r.id} className="hover:bg-[#10261D]/45 transition-colors">
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-full bg-[#0C241B] border border-[#D8AA54]/45 text-[#F4DF9B] font-display text-sm font-bold flex items-center justify-center shrink-0">
                        {getGuestInitials(r.full_name)}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-[#F6F3EB] truncate">{r.full_name}</div>
                        <div className="text-xs text-[#93A69C] truncate">
                          {r.email}
                          {r.phone ? ` · ${r.phone}` : ''}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-3 text-xs text-[#F6F3EB]">
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-[#D8AA54] shrink-0" />
                      <span>{r.reservation_date}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#93A69C] mt-1">
                      <Clock3 className="w-3.5 h-3.5 text-[#D8AA54]/75 shrink-0" />
                      <span>{r.reservation_time}</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-3 font-semibold text-[#F6F3EB]">{r.guests}</td>

                  <td className="py-3.5 px-3 max-w-[200px] truncate text-xs text-[#B8C2BC]">
                    {r.special_requests || '—'}
                  </td>

                  <td className="py-3.5 px-3">
                    <select
                      value={r.status || 'pending'}
                      onChange={(e) => handleReservationStatus(r, e.target.value)}
                      className={`admin-status-select is-${sKey}`}
                      aria-label={`Status for ${r.full_name}`}
                    >
                      <option value="pending">Pending</option>
                      <option value="reviewed">Confirmed</option>
                      <option value="archived">Cancelled</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </td>

                  <td className="py-3.5 px-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedReservation(r)}
                        className="px-2.5 py-1.5 rounded-full bg-[#0A1611] border border-[#D8AA54]/45 hover:border-[#F4DF9B] text-[#F4DF9B] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                        title="View booking details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Details
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReservationNotification(r)}
                        className="px-2.5 py-1.5 rounded-full bg-[#0A1D16] border border-[#20D890]/45 hover:bg-[#20D890]/20 text-[#7DF5C4] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                        title="Send guest status email now"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Email
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReservationStatus(r, 'reviewed', true)}
                        className="px-2.5 py-1.5 rounded-full bg-[#0F2C20] hover:bg-[#20D890] text-[#5EF2B6] hover:text-[#040706] border border-[#20D890]/35 text-[11px] font-semibold transition-colors"
                        title="Confirm & email guest"
                      >
                        Confirm
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReservationStatus(r, 'archived', true)}
                        className="px-2.5 py-1.5 rounded-full bg-[#241315] hover:bg-rose-500/80 text-rose-300 hover:text-white border border-rose-400/35 text-[11px] font-semibold transition-colors"
                        title="Cancel & email guest"
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReservationStatus(r, 'rejected', true)}
                        className="px-2 py-1.5 rounded-full bg-[#1f1316] hover:bg-rose-900/75 text-[#d89a9e] border border-[#c46d73]/35 text-[11px] font-semibold transition-colors"
                        title="Reject & email guest"
                      >
                        Reject
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReservationDelete(r)}
                        className="p-1.5 rounded-full text-rose-400 hover:bg-rose-500/20 border border-transparent hover:border-rose-400/35 transition-colors"
                        aria-label={`Delete reservation for ${r.full_name}`}
                        title="Cancel, notify & delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredReservations.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[#93A69C] text-xs">
                  {reservations.length
                    ? 'No reservations match your active filter or search.'
                    : 'No reservations found in Supabase yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  // ============================================================================
  // UNAUTHENTICATED SIGN-IN VIEW (Luxury Obsidian & Gold)
  // ============================================================================
  if (!admin && !checking) {
    return (
      <div className="admin-theme min-h-screen flex flex-col">
        <header className="admin-topbar flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {(!standaloneAdmin || Boolean(import.meta.env.VITE_PUBLIC_SITE_URL)) && (
              <button
                type="button"
                onClick={onBackHome}
                className="px-3.5 py-2 rounded-full bg-[#091611] border border-[#D8AA54]/30 hover:border-[#20D890]/60 text-[#F6F3EB] inline-flex items-center gap-2 text-xs font-semibold transition-colors"
              >
                <ArrowLeft className="w-4 h-4 text-[#D8AA54]" />
                <span>{standaloneAdmin ? 'Public Website' : 'Back to Site'}</span>
              </button>
            )}
            <NightspaceLogo />
          </div>

          <span
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border inline-flex items-center gap-2 ${
              backendConnected
                ? 'bg-[#091D15] border-[#20D890]/35 text-[#5EF2B6]'
                : 'bg-[#1D150A] border-amber-400/35 text-amber-300'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            {backendConnected ? 'Supabase Live Connected' : 'Supabase Offline / Check .env'}
          </span>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-md admin-glass-panel p-7 sm:p-9">
            {statusMsg && (
              <div
                className={`mb-5 p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                  statusMsg.type === 'success'
                    ? 'bg-[#092117] border-[#20D890]/45 text-[#7DF5C4]'
                    : 'bg-[#2A1114] border-rose-400/45 text-rose-200'
                }`}
              >
                <span>{statusMsg.text}</span>
                <button type="button" onClick={() => setStatusMsg(null)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="w-12 h-12 rounded-2xl bg-[#0A2218] border border-[#20D890]/40 flex items-center justify-center mb-5 shadow-[0_0_24px_rgba(32,216,144,0.18)]">
              <ShieldCheck className="w-6 h-6 text-[#20D890]" />
            </div>
            <h1 className="font-display text-3xl font-bold text-[#F6F3EB]">NIGHTSPACE Admin Sign In</h1>
            <p className="text-xs text-[#93A69C] mt-1.5 mb-6 leading-relaxed">
              Authenticate with your Supabase administrator account (<code className="text-[#D8AA54]">public.admins</code>).
            </p>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-widest text-[#B8C2BC] mb-1.5">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="admin@yourdomain.com"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-widest text-[#B8C2BC] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="btn-gold-metallic w-full py-3 rounded-xl text-xs font-bold uppercase tracking-widest inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Lock className="w-3.5 h-3.5" />
                {submitting ? 'Authenticating...' : 'Sign In to Control Deck'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#D8AA54]/20" />
              <span className="text-[10px] font-semibold uppercase tracking-widest text-[#93A69C]">Or</span>
              <div className="h-px flex-1 bg-[#D8AA54]/20" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#07110D] border border-[#D8AA54]/30 hover:border-[#20D890]/60 text-xs font-semibold text-[#F6F3EB] inline-flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continue with Authorized Gmail
            </button>
            <p className="mt-4 text-[11px] text-[#93A69C] text-center">
              Role-Based Access Control · Only verified <code className="text-[#20D890]">public.admins</code> permitted.
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="admin-theme min-h-screen">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="admin-shell">
        {/* LEFT NIGHTCLUB SIDEBAR */}
        <aside className={`admin-sidebar ${sidebarOpen ? 'is-mobile-open' : ''}`}>
          <div className="admin-sidebar-brand">
            <div className="w-full flex items-center justify-between lg:justify-center">
              <NightspaceLogo />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-1.5 rounded-lg border border-[#D8AA54]/25 text-[#93A69C] hover:text-white"
                aria-label="Close sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="admin-brand-caption">BAR &amp; LOUNGE</div>
          </div>

          <nav className="admin-sidebar-nav" aria-label="Admin navigation">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`admin-nav-link ${tab === item.id ? 'is-active' : ''}`}
                  aria-current={tab === item.id ? 'page' : undefined}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.count !== undefined && <span className="admin-nav-count">{item.count}</span>}
                </button>
              );
            })}

            <button type="button" onClick={handleLogout} className="admin-nav-link admin-logout-link mt-1">
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Logout</span>
            </button>
          </nav>

          {/* Good Vibes Only Emerald Cocktail Visual Card */}
          <div className="admin-vibes-card hidden sm:block">
            <img
              src="/images/drink-nebula-martini.jpg"
              alt="NIGHTSPACE Emerald Cocktail"
              className="w-full h-36 object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#040706] via-[#061810]/65 to-transparent" />
            <div className="absolute inset-0 p-3.5 flex flex-col justify-between">
              <span className="self-start px-2.5 py-0.5 rounded-full bg-[#061810]/85 border border-[#20D890]/45 text-[10px] font-semibold tracking-wider text-[#5EF2B6] shadow-[0_0_12px_rgba(32,216,144,0.3)]">
                Good Vibes Only
              </span>
              <div className="text-center">
                <Crown className="w-3.5 h-3.5 text-[#D8AA54] mx-auto mb-0.5" />
                <div className="font-display text-sm font-bold tracking-[0.18em] text-[#F6F3EB]">NIGHTSPACE</div>
                <div className="text-[9px] tracking-[0.22em] text-[#D8AA54] uppercase">Bar &amp; Lounge</div>
              </div>
            </div>
          </div>
        </aside>

        {/* MAIN RIGHT WORKSPACE */}
        <div className="admin-workspace-main">
          {/* TOP HEADER BAR */}
          <header className="admin-topbar flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-[#091611] border border-[#20D890]/35 text-[#F6F3EB]"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              {(!standaloneAdmin || Boolean(import.meta.env.VITE_PUBLIC_SITE_URL)) && (
                <button
                  type="button"
                  onClick={onBackHome}
                  className="px-3 py-1.5 rounded-full bg-[#08130E] border border-[#D8AA54]/28 hover:border-[#D8AA54]/65 text-xs font-medium text-[#CFDAD4] hover:text-[#F6F3EB] inline-flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#D8AA54]" />
                  <span className="hidden sm:inline">{standaloneAdmin ? 'Public Site' : 'Back to Site'}</span>
                </button>
              )}
            </div>

            {/* Center Gold Motto */}
            <div className="hidden xl:flex items-center gap-4">
              <span className="admin-motto-line" />
              <span className="font-display italic text-lg text-[#E5C67D] tracking-wide">
                Where Every Night Becomes a Story.
              </span>
              <span className="admin-motto-line is-right" />
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#081C14] border border-[#20D890]/40 text-xs font-semibold text-[#F4DF9B] shadow-[0_0_20px_rgba(32,216,144,0.12)]">
                <Crown className="w-3.5 h-3.5 text-[#D8AA54]" />
                Admin Panel
              </div>

              <button
                type="button"
                onClick={() => {
                  setTab('reservations');
                  setStatusFilter(pendingCount > 0 ? 'pending' : 'all');
                }}
                className="relative p-2 rounded-full bg-[#08130E] border border-[#D8AA54]/25 hover:border-[#20D890]/50 text-[#F6F3EB] transition-colors"
                title={`${pendingCount} pending reservation alerts`}
                aria-label="Pending notifications"
              >
                <Bell className="w-4 h-4 text-[#D8AA54]" />
                {pendingCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {pendingCount}
                  </span>
                )}
              </button>

              {admin && (
                <div
                  className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#08130E] border border-[#D8AA54]/25"
                  title={`${admin.email} (${admin.role})`}
                >
                  <span className="w-6 h-6 rounded-full bg-[#20D890]/20 border border-[#20D890]/55 text-[#5EF2B6] text-xs font-bold flex items-center justify-center">
                    {(admin.full_name?.[0] || admin.email?.[0] || 'A').toUpperCase()}
                  </span>
                  <span className="hidden md:inline text-xs font-semibold text-[#F6F3EB]">
                    {admin.full_name?.split(' ')[0] || 'Admin'}
                  </span>
                </div>
              )}
            </div>
          </header>

          {/* MAIN WORKSPACE CONTENT */}
          <main className="admin-main-content space-y-5">
            {checking ? (
              <div className="py-24 text-center text-[#93A69C] text-sm">Verifying Supabase Auth session...</div>
            ) : (
              <>
                {/* STATUS BANNER ALERT */}
                {statusMsg && (
                  <div
                    className={`p-4 rounded-2xl border text-xs sm:text-sm flex flex-wrap items-center justify-between gap-4 ${
                      statusMsg.type === 'success'
                        ? 'bg-[#092117] border-[#20D890]/45 text-[#86F7C9]'
                        : 'bg-[#2A1114] border-rose-400/45 text-rose-200'
                    }`}
                  >
                    <span>{statusMsg.text}</span>
                    <div className="flex items-center gap-3 ml-auto">
                      {statusMsg.action?.href && (
                        <a
                          href={statusMsg.action.href}
                          className="px-3.5 py-1.5 rounded-lg bg-[#20D890] text-[#040706] text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          {statusMsg.action.label}
                        </a>
                      )}
                      <button type="button" onClick={() => setStatusMsg(null)} aria-label="Dismiss notification">
                        <X className="w-4 h-4 opacity-75 hover:opacity-100" />
                      </button>
                    </div>
                  </div>
                )}

                {/* SECTION HERO STRIP */}
                <section className="admin-hero-strip p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#0D2119] border border-[#D8AA54]/45 flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(216,170,84,0.18)]">
                      <MetaIcon className="w-6 h-6 text-[#D8AA54]" />
                    </div>
                    <div>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F3EB]">
                        {currentMeta.title}
                      </h1>
                      <p className="text-xs text-[#93A69C] mt-0.5">{currentMeta.subtitle}</p>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#050C09]/90 border border-[#D8AA54]/28 text-xs text-[#F6F3EB]">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-[#D8AA54]" />
                      {formattedDate}
                    </span>
                    <span className="h-3.5 w-px bg-[#D8AA54]/30" />
                    <span className="inline-flex items-center gap-1.5 text-[#F4DF9B] font-semibold">
                      <Clock3 className="w-3.5 h-3.5 text-[#20D890]" />
                      {formattedTime}
                    </span>
                  </div>
                </section>

                {/* 6 KPI CARDS GRID (Dashboard & Reservations) */}
                {(tab === 'dashboard' || tab === 'reservations') && (
                  <section className="admin-stats-grid" aria-label="Live Supabase booking statistics">
                    {dashboardStats.map((stat) => {
                      const Icon = stat.icon;
                      return (
                        <button
                          key={stat.label}
                          type="button"
                          onClick={() => {
                            setTab('reservations');
                            setStatusFilter(stat.filter);
                          }}
                          className={`admin-stat-card ${stat.glow}`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <Icon className={`w-5 h-5 ${stat.iconColor}`} />
                            <span className="text-[10px] uppercase tracking-wider text-[#93A69C] font-semibold">
                              Live
                            </span>
                          </div>
                          <div className="text-2xl sm:text-3xl font-bold text-[#F6F3EB] tracking-tight">
                            {stat.value}
                          </div>
                          <div className="text-xs font-semibold text-[#CFDAD4] mt-1">{stat.label}</div>
                          <div className="text-[10px] text-[#93A69C] mt-0.5">{stat.note}</div>
                        </button>
                      );
                    })}
                  </section>
                )}

                {/* QUICK FILTER PILLS + SEARCH BAR */}
                <section className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      {
                        label: `All Reservations (${reservations.length})`,
                        active: (tab === 'dashboard' || tab === 'reservations') && statusFilter === 'all',
                        onClick: () => {
                          setTab('reservations');
                          setStatusFilter('all');
                        },
                      },
                      {
                        label: `Pending (${pendingCount})`,
                        active: tab === 'reservations' && statusFilter === 'pending',
                        onClick: () => {
                          setTab('reservations');
                          setStatusFilter('pending');
                        },
                      },
                      {
                        label: `Confirmed (${confirmedCount})`,
                        active: tab === 'reservations' && statusFilter === 'confirmed',
                        onClick: () => {
                          setTab('reservations');
                          setStatusFilter('confirmed');
                        },
                      },
                      {
                        label: `Guests (${customers.length})`,
                        active: tab === 'users',
                        onClick: () => setTab('users'),
                      },
                      {
                        label: `Events (${events.length})`,
                        active: tab === 'events',
                        onClick: () => setTab('events'),
                      },
                      {
                        label: `Gallery (${gallery.length})`,
                        active: tab === 'gallery',
                        onClick: () => setTab('gallery'),
                      },
                      {
                        label: `Enquiries (${enquiries.length})`,
                        active: tab === 'enquiries',
                        onClick: () => setTab('enquiries'),
                      },
                    ].map((pill) => (
                      <button
                        key={pill.label}
                        type="button"
                        onClick={pill.onClick}
                        className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all ${
                          pill.active
                            ? 'bg-[#0C291E] border-[#20D890] text-[#7DF5C4] shadow-[0_0_18px_rgba(32,216,144,0.28)]'
                            : 'bg-[#08110D]/90 border-[#D8AA54]/22 text-[#B8C2BC] hover:border-[#D8AA54]/60 hover:text-[#F6F3EB]'
                        }`}
                      >
                        {pill.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-[#93A69C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      placeholder="Search by guest name..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 rounded-full bg-[#07110D] border border-[#D8AA54]/28 text-xs text-[#F6F3EB] placeholder-[#93A69C] focus:outline-none focus:border-[#20D890]"
                    />
                  </div>
                </section>

                {/* DASHBOARD / RESERVATIONS WORKSPACE */}
                {(tab === 'dashboard' || tab === 'reservations') && renderReservationsTable()}

                {/* USERS TAB */}
                {tab === 'users' && (
                  <div className="admin-glass-panel p-5 sm:p-6 overflow-x-auto">
                    <div className="pb-4 mb-4 border-b border-[#D8AA54]/15 text-xs text-[#93A69C]">
                      Registered OTP guest accounts matched dynamically with their NIGHTSPACE table bookings.
                    </div>
                    <table className="w-full text-sm text-left min-w-[720px]">
                      <thead className="text-[11px] font-bold uppercase tracking-widest text-[#93A69C] border-b border-[#D8AA54]/20">
                        <tr>
                          <th className="py-3 px-3">Guest Account</th>
                          <th className="py-3 px-3">Phone &amp; Email</th>
                          <th className="py-3 px-3">Verification</th>
                          <th className="py-3 px-3">Registered</th>
                          <th className="py-3 px-3">Linked Bookings</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D8AA54]/12">
                        {filteredCustomers.map((cust) => {
                          const linked = getCustomerBookings(cust);
                          return (
                            <tr key={cust.id || cust.phone} className="hover:bg-[#10261D]/45 align-top">
                              <td className="py-3.5 px-3 font-semibold text-[#F6F3EB]">{cust.full_name}</td>
                              <td className="py-3.5 px-3 text-xs">
                                <div className="font-semibold text-[#5EF2B6]">{cust.phone}</div>
                                <div className="text-[#93A69C]">{cust.email || 'No email added'}</div>
                              </td>
                              <td className="py-3.5 px-3">
                                <span className="px-2.5 py-1 rounded-full bg-[#0C291E] border border-[#20D890]/40 text-[11px] font-semibold text-[#7DF5C4]">
                                  {cust.otp_verified !== false ? 'OTP Verified' : 'Unverified'}
                                </span>
                              </td>
                              <td className="py-3.5 px-3 text-xs text-[#93A69C]">
                                {cust.created_at ? String(cust.created_at).slice(0, 10) : '—'}
                              </td>
                              <td className="py-3.5 px-3 text-xs">
                                {linked.length === 0 ? (
                                  <span className="text-[#93A69C]">0 bookings yet</span>
                                ) : (
                                  <div className="space-y-1">
                                    {linked.map((bk) => (
                                      <div
                                        key={bk.id}
                                        className="px-2.5 py-1 rounded-lg bg-[#07110D] border border-[#D8AA54]/20 flex items-center justify-between gap-2"
                                      >
                                        <span>
                                          {bk.reservation_date} @ {bk.reservation_time} ({bk.guests}p)
                                        </span>
                                        <span className="font-semibold uppercase text-[10px] text-[#F4DF9B]">
                                          {getStatusLabel(bk.status)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        {filteredCustomers.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-10 text-center text-[#93A69C] text-xs">
                              No registered guest accounts yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* MENUS TAB */}
                {tab === 'menu' && (
                  <div className="grid lg:grid-cols-12 gap-6">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          if (menuForm.id) {
                            await adminUpdateMenuItem({ ...menuForm, price: Number(menuForm.price) });
                            notify(`Updated "${menuForm.name}".`);
                          } else {
                            await adminCreateMenuItem({ ...menuForm, price: Number(menuForm.price), is_featured: true });
                            notify(`Added "${menuForm.name}" to Supabase menu.`);
                          }
                          setMenuForm({ ...EMPTY_MENU, category_id: categories[0]?.id || 1 });
                          await onRefreshData();
                        } catch (err) {
                          notify(err.message, 'error');
                        }
                      }}
                      className="lg:col-span-5 admin-glass-panel p-6 space-y-3 self-start"
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-xl font-bold text-[#F4DF9B] flex items-center gap-2">
                          {menuForm.id ? <Edit3 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                          {menuForm.id ? 'Edit Menu Item' : 'Add Menu Item'}
                        </h2>
                        {menuForm.id && (
                          <button
                            type="button"
                            onClick={() => setMenuForm({ ...EMPTY_MENU, category_id: categories[0]?.id || 1 })}
                            className="text-xs text-[#93A69C] hover:text-white"
                          >
                            Cancel
                          </button>
                        )}
                      </div>

                      <select
                        value={menuForm.category_id}
                        onChange={(e) => setMenuForm({ ...menuForm, category_id: Number(e.target.value) })}
                        className={INPUT_CLASS}
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <input
                        required
                        placeholder="Drink or Snack Name"
                        value={menuForm.name}
                        onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                        className={INPUT_CLASS}
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          required
                          type="number"
                          step="0.01"
                          placeholder="Price (USD)"
                          value={menuForm.price}
                          onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })}
                          className={INPUT_CLASS}
                        />
                        <input
                          placeholder="Badge (e.g. House Icon)"
                          value={menuForm.badge || ''}
                          onChange={(e) => setMenuForm({ ...menuForm, badge: e.target.value })}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <ImageDropZone
                        label="Drink / Item Photo"
                        value={menuForm.image_url}
                        onChange={(url) => setMenuForm((prev) => ({ ...prev, image_url: url }))}
                        onUploadSuccess={(msg) => notify(msg)}
                        onUploadError={(msg) => notify(msg, 'error')}
                      />
                      <input
                        placeholder="Ingredients / Elements"
                        value={menuForm.ingredients || ''}
                        onChange={(e) => setMenuForm({ ...menuForm, ingredients: e.target.value })}
                        className={INPUT_CLASS}
                      />
                      <textarea
                        required
                        rows={3}
                        placeholder="Description"
                        value={menuForm.description}
                        onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                        className={INPUT_CLASS}
                      />
                      <button
                        type="submit"
                        className="btn-gold-metallic w-full py-3 rounded-xl text-xs font-bold uppercase tracking-widest"
                      >
                        {menuForm.id ? 'Update Menu Item' : 'Save Menu Item'}
                      </button>
                    </form>

                    <div className="lg:col-span-7 space-y-3">
                      {filteredMenu.map((m) => (
                        <div
                          key={m.id}
                          className="admin-glass-panel p-4 flex items-center justify-between gap-4 hover:border-[#20D890]/50 transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <img src={m.image_url} alt={m.name} className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#D8AA54]/25" />
                            <div className="min-w-0">
                              <div className="font-bold text-[#F6F3EB] truncate">{m.name}</div>
                              <div className="text-xs text-[#5EF2B6] font-medium">
                                {m.category_name} · ${Number(m.price).toFixed(2)}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setMenuForm(m)}
                              className="p-2 rounded-lg text-[#D8AA54] hover:bg-[#0D241C]"
                              aria-label="Edit menu item"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await adminDeleteMenuItem(m.id);
                                  await onRefreshData();
                                  notify('Menu item removed.');
                                } catch (err) {
                                  notify(err.message, 'error');
                                }
                              }}
                              className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/20"
                              aria-label="Delete menu item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* EVENTS TAB */}
                {tab === 'events' && (
                  <div className="grid lg:grid-cols-12 gap-6">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          if (eventForm.id) {
                            await adminUpdateEvent(eventForm);
                            notify(`Updated event "${eventForm.title}".`);
                          } else {
                            await adminCreateEvent(eventForm);
                            notify(`Published event "${eventForm.title}".`);
                          }
                          setEventForm(EMPTY_EVENT);
                          await onRefreshData();
                        } catch (err) {
                          notify(err.message, 'error');
                        }
                      }}
                      className="lg:col-span-5 admin-glass-panel p-6 space-y-3 self-start"
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-xl font-bold text-[#F4DF9B] flex items-center gap-2">
                          {eventForm.id ? <Edit3 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                          {eventForm.id ? 'Edit Event' : 'Publish Event'}
                        </h2>
                        {eventForm.id && (
                          <button
                            type="button"
                            onClick={() => setEventForm(EMPTY_EVENT)}
                            className="text-xs text-[#93A69C] hover:text-white"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                      <input
                        required
                        placeholder="Event Title"
                        value={eventForm.title}
                        onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                        className={INPUT_CLASS}
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          required
                          type="date"
                          value={eventForm.event_date}
                          onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })}
                          className={INPUT_CLASS}
                        />
                        <input
                          required
                          placeholder="22:00 - 03:30"
                          value={eventForm.event_time}
                          onChange={(e) => setEventForm({ ...eventForm, event_time: e.target.value })}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          required
                          placeholder="Weekend DJ Night"
                          value={eventForm.category}
                          onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                          className={INPUT_CLASS}
                        />
                        <input
                          placeholder="DJ / Act Name"
                          value={eventForm.dj_or_act || ''}
                          onChange={(e) => setEventForm({ ...eventForm, dj_or_act: e.target.value })}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <ImageDropZone
                        label="Event Photo"
                        value={eventForm.image_url}
                        onChange={(url) => setEventForm((prev) => ({ ...prev, image_url: url }))}
                        onUploadSuccess={(msg) => notify(msg)}
                        onUploadError={(msg) => notify(msg, 'error')}
                      />
                      <textarea
                        required
                        rows={3}
                        placeholder="Event Description"
                        value={eventForm.description}
                        onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                        className={INPUT_CLASS}
                      />
                      <button
                        type="submit"
                        className="btn-gold-metallic w-full py-3 rounded-xl text-xs font-bold uppercase tracking-widest"
                      >
                        {eventForm.id ? 'Update Event' : 'Save Event'}
                      </button>
                    </form>

                    <div className="lg:col-span-7 space-y-3">
                      {filteredEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="admin-glass-panel p-4 flex items-center justify-between gap-4 hover:border-[#20D890]/50 transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <img src={ev.image_url} alt={ev.title} className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#D8AA54]/25" />
                            <div className="min-w-0">
                              <div className="font-bold text-[#F6F3EB] truncate">{ev.title}</div>
                              <div className="text-xs text-[#93A69C]">
                                {ev.event_date} · {ev.event_time} · <span className="text-[#5EF2B6]">{ev.category}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEventForm(ev)}
                              className="p-2 rounded-lg text-[#D8AA54] hover:bg-[#0D241C]"
                              aria-label="Edit event"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await adminDeleteEvent(ev.id);
                                  await onRefreshData();
                                  notify('Event deleted.');
                                } catch (err) {
                                  notify(err.message, 'error');
                                }
                              }}
                              className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/20"
                              aria-label="Delete event"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* GALLERY TAB */}
                {tab === 'gallery' && (
                  <div className="grid lg:grid-cols-12 gap-6">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!galleryForm.image_url?.trim()) {
                          notify('Please drop or upload a photo before saving.', 'error');
                          return;
                        }
                        try {
                          const rawPrice = String(galleryForm.price || '').trim();
                          const rawCap = String(galleryForm.caption || '').trim();
                          const priceTag = rawPrice ? `$${Number(rawPrice).toFixed(2)}` : '';
                          const combinedCaption =
                            priceTag && !rawCap.includes(priceTag)
                              ? [priceTag, rawCap].filter(Boolean).join(' · ')
                              : rawCap;

                          if (galleryForm.id) {
                            await adminUpdateGalleryItem({ ...galleryForm, caption: combinedCaption });
                            notify(`Updated gallery item "${galleryForm.title}".`);
                          } else {
                            await adminCreateGalleryItem({ ...galleryForm, caption: combinedCaption });
                            notify(`Added "${galleryForm.title}" to Gallery.`);
                          }
                          setGalleryForm(EMPTY_GALLERY);
                          await onRefreshData();
                        } catch (err) {
                          notify(err.message, 'error');
                        }
                      }}
                      className="lg:col-span-5 admin-glass-panel p-6 space-y-3 self-start"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display text-xl font-bold text-[#F4DF9B] flex items-center gap-2">
                          {galleryForm.id ? <Edit3 className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                          {galleryForm.id ? 'Edit Gallery Photo' : 'Add Gallery Photo'}
                        </h2>
                        {galleryForm.id ? (
                          <button
                            type="button"
                            onClick={() => setGalleryForm(EMPTY_GALLERY)}
                            className="text-xs text-[#93A69C] hover:text-white"
                          >
                            Cancel
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setTab('menu')}
                            className="text-[11px] font-semibold text-[#5EF2B6] hover:underline"
                          >
                            Add Menu Item w/ Price →
                          </button>
                        )}
                      </div>

                      <input
                        required
                        placeholder="Photo or Bottle Name"
                        value={galleryForm.title}
                        onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                        className={INPUT_CLASS}
                      />
                      <div className="grid grid-cols-3 gap-2.5">
                        <input
                          required
                          placeholder="Category"
                          value={galleryForm.category}
                          onChange={(e) => setGalleryForm({ ...galleryForm, category: e.target.value })}
                          className={INPUT_CLASS}
                        />
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Price $ (opt)"
                          value={galleryForm.price}
                          onChange={(e) => setGalleryForm({ ...galleryForm, price: e.target.value })}
                          className={INPUT_CLASS}
                        />
                        <select
                          value={galleryForm.aspect_ratio}
                          onChange={(e) => setGalleryForm({ ...galleryForm, aspect_ratio: e.target.value })}
                          className={INPUT_CLASS}
                        >
                          <option value="square">Square</option>
                          <option value="wide">Wide</option>
                          <option value="tall">Tall</option>
                        </select>
                      </div>
                      <ImageDropZone
                        label="Gallery Photo"
                        value={galleryForm.image_url}
                        onChange={(url) => setGalleryForm((prev) => ({ ...prev, image_url: url }))}
                        onUploadSuccess={(msg) => notify(msg)}
                        onUploadError={(msg) => notify(msg, 'error')}
                      />
                      <input
                        placeholder="Caption / Tasting Note (optional)"
                        value={galleryForm.caption}
                        onChange={(e) => setGalleryForm({ ...galleryForm, caption: e.target.value })}
                        className={INPUT_CLASS}
                      />
                      <button
                        type="submit"
                        className="btn-gold-metallic w-full py-3 rounded-xl text-xs font-bold uppercase tracking-widest"
                      >
                        {galleryForm.id ? 'Update Gallery Photo' : 'Add to Gallery'}
                      </button>
                    </form>

                    <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
                      {filteredGallery.map((g) => (
                        <div
                          key={g.id}
                          className="admin-glass-panel p-3.5 flex items-center justify-between gap-3 hover:border-[#20D890]/50 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img src={g.image_url} alt={g.title} className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#D8AA54]/25" />
                            <div className="truncate">
                              <div className="text-sm font-bold text-[#F6F3EB] truncate">{g.title}</div>
                              <div className="text-xs text-[#5EF2B6]">{g.category}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setGalleryForm({ ...g, price: '', caption: g.caption || '' })}
                              className="p-2 rounded-lg text-[#D8AA54] hover:bg-[#0D241C]"
                              aria-label="Edit gallery item"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await adminDeleteGalleryItem(g.id);
                                  await onRefreshData();
                                  notify('Gallery image removed.');
                                } catch (err) {
                                  notify(err.message, 'error');
                                }
                              }}
                              className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/20"
                              aria-label="Delete gallery item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ENQUIRIES TAB */}
                {tab === 'enquiries' && (
                  <div className="space-y-4">
                    <div className="admin-glass-panel px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-[#CFDAD4]">
                        Updating an enquiry (<strong className="text-[#F6F3EB]">Replied / Closed</strong>) automatically
                        notifies the guest&apos;s email.
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#F4DF9B] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={autoEmailGuest}
                          onChange={(e) => setAutoEmailGuest(e.target.checked)}
                          className="w-4 h-4 accent-[#20D890] rounded"
                        />
                        Auto-send Gmail / concierge email
                      </label>
                    </div>

                    {filteredEnquiries.map((enq) => (
                      <div
                        key={enq.id}
                        className="admin-glass-panel p-5 flex flex-wrap items-start justify-between gap-4 hover:border-[#20D890]/45 transition-colors"
                      >
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-widest text-[#D8AA54]">{enq.subject}</div>
                          <div className="font-bold text-[#F6F3EB] text-lg mt-0.5">{enq.name}</div>
                          <div className="text-xs text-[#93A69C]">
                            {enq.email} {enq.phone ? `· ${enq.phone}` : ''}
                          </div>
                          <p className="mt-2 text-sm text-[#CFDAD4] max-w-2xl">{enq.message}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={enq.status}
                            onChange={(e) => handleEnquiryStatus(enq, e.target.value)}
                            className="bg-[#06120D] border border-[#D8AA54]/30 rounded-full px-3 py-1.5 text-xs text-[#F6F3EB] focus:outline-none focus:border-[#20D890]"
                          >
                            <option value="new">New</option>
                            <option value="replied">Replied</option>
                            <option value="closed">Closed</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleEnquiryStatus(enq, 'replied', true)}
                            className="px-3 py-1.5 rounded-full bg-[#0F2C20] hover:bg-[#20D890] text-[#5EF2B6] hover:text-[#040706] border border-[#20D890]/35 text-[11px] font-semibold transition-colors"
                          >
                            Reply &amp; Email
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEnquiryStatus(enq, 'closed', true)}
                            className="px-3 py-1.5 rounded-full bg-[#1C1A10] hover:bg-[#D8AA54] text-[#F4DF9B] hover:text-[#040706] border border-[#D8AA54]/35 text-[11px] font-semibold transition-colors"
                          >
                            Close &amp; Email
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await adminDeleteEnquiry(enq.id);
                                await loadProtectedData();
                                notify('Enquiry deleted.');
                              } catch (err) {
                                notify(err.message, 'error');
                              }
                            }}
                            className="p-2 rounded-full text-rose-400 hover:bg-rose-500/20"
                            aria-label="Delete enquiry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {filteredEnquiries.length === 0 && (
                      <div className="admin-glass-panel p-10 text-center text-[#93A69C] text-sm">
                        No customer enquiries found yet.
                      </div>
                    )}
                  </div>
                )}

                {/* SETTINGS TAB */}
                {tab === 'settings' && (
                  <section className="grid md:grid-cols-2 gap-5">
                    <article className="admin-glass-panel p-6 space-y-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D8AA54]">
                          GUEST COMMUNICATION
                        </span>
                        <h2 className="font-display text-2xl font-bold text-[#F6F3EB] mt-1">Email Notifications</h2>
                        <p className="text-xs text-[#93A69C] mt-1.5 leading-relaxed">
                          Automatically trigger the NIGHTSPACE luxury status email template whenever bookings are Confirmed,
                          Cancelled, Rejected, or Pending.
                        </p>
                      </div>

                      <label className="flex items-center justify-between gap-4 pt-4 border-t border-[#D8AA54]/15 cursor-pointer">
                        <span>
                          <strong className="block text-sm text-[#F6F3EB]">Auto-send guest status emails</strong>
                          <small className="text-xs text-[#93A69C]">
                            {autoEmailGuest
                              ? 'Enabled — sends Gmail/SMTP notifications automatically.'
                              : 'Manual mode — click Email on any booking row.'}
                          </small>
                        </span>
                        <input
                          type="checkbox"
                          checked={autoEmailGuest}
                          onChange={(e) => setAutoEmailGuest(e.target.checked)}
                          className="w-5 h-5 accent-[#20D890] cursor-pointer"
                        />
                      </label>
                    </article>

                    <article className="admin-glass-panel p-6 space-y-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D8AA54]">
                          INFRASTRUCTURE
                        </span>
                        <h2 className="font-display text-2xl font-bold text-[#F6F3EB] mt-1">Supabase Live Sync</h2>
                        <p className="text-xs text-[#93A69C] mt-1.5 leading-relaxed">
                          Reservations, Menu, Events, Gallery, Enquiries, and RBAC administrator security run directly on
                          your connected Supabase project.
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 text-xs font-semibold text-[#CFDAD4]">
                        <span className={backendConnected ? 'admin-live-dot' : 'admin-live-dot is-offline'} />
                        {backendConnected ? 'Live connection active' : 'Supabase offline — check .env'}
                      </div>

                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await Promise.all([loadProtectedData(), onRefreshData?.()]);
                            notify('All live Supabase records refreshed.');
                          } catch (err) {
                            notify(err.message, 'error');
                          }
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#0B2219] border border-[#20D890]/45 hover:border-[#20D890] text-xs font-bold text-[#7DF5C4] inline-flex items-center gap-2 transition-colors"
                      >
                        Refresh Dashboard Data
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </article>
                  </section>
                )}
              </>
            )}
          </main>

          {/* NIGHTCLUB LUXURY FOOTER BAR */}
          <footer className="px-6 py-4 border-t border-[#D8AA54]/18 bg-[#030605]/90 flex flex-wrap items-center justify-between gap-4 text-xs text-[#93A69C]">
            <div className="flex flex-wrap items-center gap-5">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#D8AA54]" />
                777 Obsidian Avenue, Metro Quarter
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#D8AA54]" />
                +1 (555) 010-7788
              </span>
            </div>
            <div className="font-display italic text-base text-[#D8AA54]">We look forward to welcoming you!</div>
          </footer>
        </div>
      </div>

      {/* BOOKING DETAILS GLASS MODAL */}
      {selectedReservation && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedReservation(null);
          }}
        >
          <section className="admin-booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-modal-title">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#D8AA54]/20">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#D8AA54]">
                  Reservation Details · NS-{String(selectedReservation.id).padStart(4, '0')}
                </span>
                <h2 id="booking-modal-title" className="font-display text-3xl font-bold text-[#F6F3EB] mt-1">
                  {selectedReservation.full_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReservation(null)}
                className="p-2 rounded-xl bg-[#07110D] border border-[#D8AA54]/25 text-[#93A69C] hover:text-[#F6F3EB]"
                aria-label="Close booking details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 py-5 text-xs">
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#93A69C] mb-1">Email</span>
                <strong className="text-[#F6F3EB] break-all">{selectedReservation.email || '—'}</strong>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#93A69C] mb-1">Phone</span>
                <strong className="text-[#F6F3EB]">{selectedReservation.phone || '—'}</strong>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#93A69C] mb-1">Date</span>
                <strong className="text-[#F6F3EB]">{selectedReservation.reservation_date || '—'}</strong>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#93A69C] mb-1">Seating Time</span>
                <strong className="text-[#F6F3EB]">{selectedReservation.reservation_time || '—'}</strong>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#93A69C] mb-1">Party Size</span>
                <strong className="text-[#F6F3EB]">{selectedReservation.guests || 0} Guests</strong>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#93A69C] mb-1">Status</span>
                <span
                  className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold admin-status-select is-${getStatusKey(
                    selectedReservation.status
                  )}`}
                >
                  {getStatusLabel(selectedReservation.status)}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#060E0B] border border-[#D8AA54]/20 text-xs">
              <span className="block text-[10px] uppercase tracking-wider text-[#93A69C] mb-1">Special Requests</span>
              <p className="text-[#CFDAD4] leading-relaxed">
                {selectedReservation.special_requests || 'No special requests provided.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => handleReservationStatus(selectedReservation, 'reviewed', true)}
                className="px-3.5 py-2 rounded-xl bg-[#0F2C20] hover:bg-[#20D890] text-[#5EF2B6] hover:text-[#040706] border border-[#20D890]/40 text-xs font-bold transition-colors"
              >
                Confirm &amp; Email
              </button>
              <button
                type="button"
                onClick={() => handleReservationNotification(selectedReservation)}
                className="px-3.5 py-2 rounded-xl bg-[#1A1508] hover:bg-[#D8AA54] text-[#F4DF9B] hover:text-[#040706] border border-[#D8AA54]/45 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                Send Guest Email
              </button>
              <button
                type="button"
                onClick={() => setSelectedReservation(null)}
                className="px-3.5 py-2 rounded-xl bg-[#08120E] border border-[#D8AA54]/20 text-xs font-semibold text-[#CFDAD4] hover:text-white"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
