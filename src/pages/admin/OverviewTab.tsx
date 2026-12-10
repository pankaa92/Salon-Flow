import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  CreditCard,
  Info,
  PieChart as PieChartIcon,
  Plus,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSalon } from '../../context/SalonContext';
import { Appointment, CustomerRecord, PaymentRecord } from '../../types/salon';
import {
  addDaysToDateStr,
  formatCurrency,
  formatMinutesToTime,
  formatReadableDate,
  getTodayDateStr,
} from '../../utils/formatting';

interface OverviewTabProps {
  appointments: Appointment[];
  customers: CustomerRecord[];
  payments: PaymentRecord[];
  onNavigateTab: (tab: string) => void;
  onOpenWalkIn: () => void;
}

const DONUT_COLORS = ['#D4B883', '#147256', '#7BA895', '#0E5A43', '#466157'];

function SparklineWave({
  values,
  stroke,
  id,
}: {
  values: number[];
  stroke: string;
  id: string;
}) {
  const pts = values.length >= 2 ? values : [0, 1, 0, 2, 1, 3];
  const max = Math.max(...pts, 1);
  const w = 220;
  const h = 40;
  const step = w / Math.max(pts.length - 1, 1);

  const coords = pts.map((v, i) => ({
    x: i * step,
    y: h - 6 - (v / max) * (h - 14),
  }));

  const linePath = coords
    .map((c, idx) => (idx === 0 ? `M ${c.x} ${c.y}` : `L ${c.x} ${c.y}`))
    .join(' ');
  const areaPath = `${linePath} L ${w} ${h} L 0 ${h} Z`;

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="w-full h-9 mt-3 overflow-visible"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${id})`} />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  appointments,
  customers,
  payments,
  onNavigateTab,
  onOpenWalkIn,
}) => {
  const { user, profile } = useAuth();
  const { settings, services } = useSalon();
  const [period, setPeriod] = useState<'month' | 'today' | 'all'>('month');

  const todayStr = getTodayDateStr(settings.timezone);
  const monthPrefix = todayStr.slice(0, 7);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const firstName = (profile?.fullName || user?.displayName || 'Owner').split(' ')[0];

  const metrics = useMemo(() => {
    const scopedApts = appointments.filter((a) => {
      if (period === 'today') return a.dateStr === todayStr;
      if (period === 'month') return a.dateStr.startsWith(monthPrefix);
      return true;
    });

    const todaysApts = appointments.filter((a) => a.dateStr === todayStr);
    const upcomingApts = appointments.filter(
      (a) => a.dateStr >= todayStr && (a.status === 'pending' || a.status === 'confirmed')
    );

    const activeScoped = scopedApts.filter((a) => a.status !== 'cancelled');
    const completed = scopedApts.filter((a) => a.status === 'completed');
    const cancelled = scopedApts.filter((a) => a.status === 'cancelled');
    const pending = appointments.filter((a) => a.status === 'pending');

    const scopedCollected = activeScoped
      .filter((a) => a.paymentStatus !== 'refunded')
      .reduce((sum, a) => sum + (a.paidAmount || 0), 0);

    const scopedScheduled = activeScoped.reduce((sum, a) => sum + (a.totalAmount || 0), 0);

    const todaysRevenue = todaysApts
      .filter((a) => a.status !== 'cancelled' && a.paymentStatus !== 'refunded')
      .reduce((sum, a) => sum + (a.paidAmount || 0), 0);

    const netPaymentsTotal = payments.reduce(
      (sum, p) => sum + (p.paymentStatus === 'refunded' ? -p.amount : p.amount),
      0
    );

    const newCustomers = customers.filter((c) =>
      (c.lastAppointmentDate || '').startsWith(monthPrefix)
    ).length;

    const completionRate =
      activeScoped.length > 0 ? Math.round((completed.length / activeScoped.length) * 100) : 0;

    const collectionRate =
      scopedScheduled > 0 ? Math.min(100, Math.round((scopedCollected / scopedScheduled) * 100)) : 0;

    return {
      scopedCount: scopedApts.length,
      todaysCount: todaysApts.length,
      upcomingCount: upcomingApts.length,
      completedCount: completed.length,
      pendingCount: pending.length,
      cancelledCount: cancelled.length,
      scopedCollected,
      scopedScheduled,
      todaysRevenue,
      netPaymentsTotal,
      totalCustomers: customers.length,
      newCustomers,
      completionRate,
      collectionRate,
      upcomingList: [...upcomingApts]
        .sort((a, b) =>
          a.dateStr === b.dateStr
            ? a.startMinutes - b.startMinutes
            : a.dateStr.localeCompare(b.dateStr)
        )
        .slice(0, 4),
    };
  }, [appointments, customers, payments, period, todayStr, monthPrefix]);

  const chartData = useMemo(() => {
    const days: { label: string; collected: number; scheduled: number; bookings: number }[] = [];
    for (let i = -5; i <= 1; i += 1) {
      const d = addDaysToDateStr(todayStr, i);
      const dayApts = appointments.filter((a) => a.dateStr === d && a.status !== 'cancelled');
      const collected = dayApts
        .filter((a) => a.paymentStatus !== 'refunded')
        .reduce((s, a) => s + (a.paidAmount || 0), 0);
      const scheduled = dayApts.reduce((s, a) => s + (a.totalAmount || 0), 0);
      days.push({
        label: d.slice(5),
        collected,
        scheduled,
        bookings: dayApts.length,
      });
    }
    return days;
  }, [appointments, todayStr]);

  const categoryBreakdown = useMemo(() => {
    const serviceCatMap = new Map(services.map((s) => [s.id, s.categoryName || 'Services']));
    const totals: Record<string, { name: string; value: number; count: number }> = {};

    for (const apt of appointments) {
      if (apt.status === 'cancelled') continue;
      for (const item of apt.items) {
        const catName = serviceCatMap.get(item.serviceId) || item.serviceNameSnapshot;
        if (!totals[catName]) {
          totals[catName] = { name: catName, value: 0, count: 0 };
        }
        totals[catName].value += item.priceSnapshot || 0;
        totals[catName].count += 1;
      }
    }

    const sorted = Object.values(totals).sort((a, b) => b.value - a.value);
    const grandTotal = sorted.reduce((s, x) => s + x.value, 0);
    const top = sorted.slice(0, 5).map((item, idx) => ({
      ...item,
      pct: grandTotal > 0 ? Math.round((item.value / grandTotal) * 100) : 0,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));

    return { items: top, grandTotal };
  }, [appointments, services]);

  const topService = categoryBreakdown.items[0];

  return (
    <div className="space-y-6">
      {/* Editorial Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1 pb-2 border-b border-[#D4B883]/18">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4B883] mb-1">
            Concierge Overview
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-white">
            {greeting}, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-[#96ABA2] mt-1">
            Bookings, revenue pacing, and guest activity across {settings.salonName}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-sm bg-[#0A1612] border border-[#D4B883]/20">
            {(
              [
                { id: 'month', label: 'This Month' },
                { id: 'today', label: 'Today' },
                { id: 'all', label: 'All Time' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`px-3 py-1.5 rounded-xs text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  period === opt.id
                    ? 'bg-[#0E5A43] text-white border border-[#D4B883]/30'
                    : 'text-[#96ABA2] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenWalkIn}
            className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Walk-In
          </button>
        </div>
      </div>

      {/* 4 Unified Royal Emerald KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="admin-card rounded-sm p-5 flex flex-col justify-between">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-sm bg-[#0E5A43]/35 border border-[#D4B883]/30 flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4 text-[#D4B883]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#96ABA2]">
                {period === 'today' ? "Today's Collected" : period === 'month' ? 'Monthly Collected' : 'Total Collected'}
              </p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums tracking-tight font-mono">
                {formatCurrency(metrics.scopedCollected, settings.currency)}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#D4B883] tabular-nums">
                Today: {formatCurrency(metrics.todaysRevenue, settings.currency)}
              </p>
            </div>
          </div>
          <SparklineWave
            id="sparkCollected"
            stroke="#D4B883"
            values={chartData.map((d) => d.collected)}
          />
        </div>

        <div className="admin-card rounded-sm p-5 flex flex-col justify-between">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-sm bg-[#0A1612] border border-[#D4B883]/25 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4 text-[#D4B883]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#96ABA2]">
                {period === 'today' ? "Today's Bookings" : 'Scheduled Bookings'}
              </p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums tracking-tight font-mono">
                {metrics.scopedCount}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#D2DDD7] tabular-nums">
                {metrics.pendingCount} pending · {metrics.upcomingCount} upcoming
              </p>
            </div>
          </div>
          <SparklineWave
            id="sparkBookings"
            stroke="#228B6B"
            values={chartData.map((d) => d.bookings)}
          />
        </div>

        <div className="admin-card rounded-sm p-5 flex flex-col justify-between">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-sm bg-[#0A1612] border border-[#D4B883]/25 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-[#6ED3A5]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#96ABA2]">Completed / Cancelled</p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums tracking-tight font-mono">
                {metrics.completedCount}{' '}
                <span className="text-base font-normal text-[#96ABA2]">/ {metrics.cancelledCount}</span>
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#6ED3A5] tabular-nums">
                {metrics.completionRate}% fulfillment rate
              </p>
            </div>
          </div>
          <SparklineWave
            id="sparkFulfillment"
            stroke="#6ED3A5"
            values={chartData.map((d) => Math.max(0, d.scheduled - d.collected + d.bookings * 500))}
          />
        </div>

        <div className="admin-card rounded-sm p-5 flex flex-col justify-between">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-sm bg-[#0A1612] border border-[#D4B883]/25 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-[#D4B883]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#96ABA2]">Total Clients</p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums tracking-tight font-mono">
                {metrics.totalCustomers}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#D4B883] tabular-nums">
                {metrics.newCustomers} active this month
              </p>
            </div>
          </div>
          <SparklineWave
            id="sparkClients"
            stroke="#D4B883"
            values={chartData.map((d) => d.scheduled)}
          />
        </div>
      </div>

      {/* Middle Row: Bar Chart + Donut Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 admin-card rounded-sm p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm bg-[#0A1612] border border-[#D4B883]/22 flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-[#D4B883]" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Collected vs Scheduled Revenue</h2>
                <p className="text-[11px] text-[#7C9289]">7-day studio revenue flow ({settings.currency})</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#D2DDD7]">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#D4B883]" />
                Collected
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#D2DDD7]">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#147256]" />
                Scheduled
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(212, 184, 131, 0.12)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#96ABA2' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#96ABA2' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(212, 184, 131, 0.06)' }}
                  contentStyle={{
                    backgroundColor: '#0A1612',
                    border: '1px solid rgba(212, 184, 131, 0.30)',
                    borderRadius: '2px',
                    color: '#F4F7F5',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="collected" name={`Collected (${settings.currency})`} fill="#D4B883" radius={[2, 2, 0, 0]} maxBarSize={22} />
                <Bar dataKey="scheduled" name={`Scheduled (${settings.currency})`} fill="#147256" radius={[2, 2, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Category Breakdown Donut */}
        <div className="lg:col-span-5 admin-card rounded-sm p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm bg-[#0A1612] border border-[#D4B883]/22 flex items-center justify-center">
                <PieChartIcon className="w-4 h-4 text-[#D4B883]" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Bookings by Category</h2>
                <p className="text-[11px] text-[#7C9289]">Service value distribution</p>
              </div>
            </div>
          </div>

          {categoryBreakdown.items.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-xs text-[#96ABA2] text-center">
              Service breakdown will appear automatically as appointments are booked.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 flex-1">
              <div className="sm:col-span-6 h-52 relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown.items}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={56}
                      outerRadius={80}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {categoryBreakdown.items.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A1612',
                        border: '1px solid rgba(212, 184, 131, 0.30)',
                        borderRadius: '2px',
                        color: '#F4F7F5',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-base font-semibold text-white font-mono tabular-nums">
                    {formatCurrency(categoryBreakdown.grandTotal, settings.currency)}
                  </span>
                  <span className="text-[10px] text-[#96ABA2]">Booked Value</span>
                </div>
              </div>

              <div className="sm:col-span-6 space-y-2.5">
                {categoryBreakdown.items.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 min-w-0 text-[#D2DDD7]">
                      <span
                        className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-mono font-semibold text-white tabular-nums shrink-0">
                      {item.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom 3-Column Operations & Insights Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Salon Insights */}
        <div className="admin-card rounded-sm p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#D4B883]/14">
            <h2 className="text-sm font-semibold text-white">Hospitality Insights</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="text-xs font-medium text-[#D4B883] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3.5">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-sm bg-[#0A1612] border border-[#D4B883]/22 flex items-center justify-center shrink-0">
                <TrendingUp className="w-3.5 h-3.5 text-[#D4B883]" />
              </div>
              <div className="min-w-0 text-xs">
                <p className="font-medium text-white tabular-nums">
                  Collection rate is {metrics.collectionRate}% this period
                </p>
                <p className="text-[#96ABA2] mt-0.5 tabular-nums">
                  {formatCurrency(metrics.netPaymentsTotal, settings.currency)} net payments recorded in ledger
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-sm bg-[#8A6728]/25 border border-[#D4B883]/45 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-3.5 h-3.5 text-[#E6CFA3]" />
              </div>
              <div className="min-w-0 text-xs">
                <p className="font-medium text-white tabular-nums">
                  {metrics.pendingCount} pending confirmation{metrics.pendingCount === 1 ? '' : 's'}
                </p>
                <p className="text-[#96ABA2] mt-0.5">
                  {metrics.pendingCount > 0
                    ? 'Review pending requests in Appointments to lock stylist slots.'
                    : 'All incoming bookings have been confirmed.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-sm bg-[#0A1612] border border-[#D4B883]/22 flex items-center justify-center shrink-0">
                <Info className="w-3.5 h-3.5 text-[#6ED3A5]" />
              </div>
              <div className="min-w-0 text-xs">
                <p className="font-medium text-white truncate">
                  {topService ? `Top category: ${topService.name}` : 'Catalog ready for bookings'}
                </p>
                <p className="text-[#96ABA2] mt-0.5 tabular-nums">
                  {topService
                    ? `${topService.count} bookings (${topService.pct}% of service revenue)`
                    : 'Popular services will highlight automatically.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Upcoming Appointments Queue */}
        <div className="admin-card rounded-sm p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#D4B883]/14">
            <h2 className="text-sm font-semibold text-white">Upcoming Appointments</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('appointments')}
              className="text-xs font-medium text-[#D4B883] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {metrics.upcomingList.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#96ABA2]">
              No upcoming appointments scheduled yet.
            </div>
          ) : (
            <div className="space-y-3">
              {metrics.upcomingList.map((apt, idx) => (
                <div key={apt.id} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-sm border flex items-center justify-center font-semibold text-[11px] shrink-0 ${
                        idx % 2 === 0
                          ? 'bg-[#0E5A43]/35 text-[#F4F7F5] border-[#147256]'
                          : 'bg-[#0A1612] text-[#D4B883] border-[#D4B883]/30'
                      }`}
                    >
                      {apt.customerName
                        .split(' ')
                        .map((p) => p[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-white truncate">{apt.customerName}</p>
                      <p className="text-[#96ABA2] truncate tabular-nums">
                        {formatReadableDate(apt.dateStr)} · {formatMinutesToTime(apt.startMinutes)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono font-semibold text-white tabular-nums">
                      {formatCurrency(apt.totalAmount, settings.currency)}
                    </p>
                    <p className="text-[11px] text-[#D4B883] capitalize">
                      {apt.status.replace('_', ' ')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Settlement Pipeline Target Card */}
        <div className="admin-card rounded-sm p-6 border-[#147256]/60 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#D4B883]">
              <Target className="w-4 h-4" />
              <h2 className="text-sm font-semibold text-white">Settlement Pipeline</h2>
            </div>
            <p className="font-serif text-2xl font-normal text-white tracking-tight">
              {settings.salonName} Ledger
            </p>
            <p className="text-sm font-mono font-semibold text-white tabular-nums">
              {formatCurrency(metrics.scopedCollected, settings.currency)}{' '}
              <span className="text-[#96ABA2] font-normal">
                / {formatCurrency(metrics.scopedScheduled, settings.currency)}
              </span>
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-2 bg-[#07110E] border border-[#D4B883]/18 overflow-hidden">
                <div
                  className="h-full bg-[#147256] transition-all"
                  style={{ width: `${Math.max(4, metrics.collectionRate)}%` }}
                />
              </div>
              <span className="text-xs font-mono font-semibold text-[#D4B883] tabular-nums">
                {metrics.collectionRate}%
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#D4B883]/14">
              <button
                type="button"
                onClick={() => onNavigateTab('payments')}
                className="text-xs font-medium text-[#D4B883] hover:text-white transition-colors cursor-pointer"
              >
                Open Payments Ledger
              </button>
              <button
                type="button"
                onClick={onOpenWalkIn}
                className="px-3 py-1.5 rounded-sm bg-[#0A1612] border border-[#D4B883]/28 hover:border-[#D4B883] text-[#F4F7F5] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                + Walk-In
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
