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

const DONUT_COLORS = ['#B7A18D', '#713B4C', '#8C7A6B', '#4B2834', '#525054'];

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
          <stop offset="0%" stopColor={stroke} stopOpacity="0.26" />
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1 pb-2 border-b border-[#B7A18D]/15">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#B7A18D] mb-1">
            Studio Overview
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-white">
            {greeting}, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-[#A39B95] mt-1">
            Bookings, revenue pacing, and guest activity across {settings.salonName}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-sm bg-[#111113] border border-[#B7A18D]/18">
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
                    ? 'bg-[#713B4C] text-white'
                    : 'text-[#A39B95] hover:text-white'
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

      {/* 4 Unified Charcoal KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="admin-card rounded-sm p-5 flex flex-col justify-between">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-sm bg-[#713B4C]/25 border border-[#B7A18D]/25 flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4 text-[#B7A18D]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#A39B95]">
                {period === 'today' ? "Today's Collected" : period === 'month' ? 'Monthly Collected' : 'Total Collected'}
              </p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums tracking-tight font-mono">
                {formatCurrency(metrics.scopedCollected, settings.currency)}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#B7A18D] tabular-nums">
                Today: {formatCurrency(metrics.todaysRevenue, settings.currency)}
              </p>
            </div>
          </div>
          <SparklineWave
            id="sparkCollected"
            stroke="#B7A18D"
            values={chartData.map((d) => d.collected)}
          />
        </div>

        <div className="admin-card rounded-sm p-5 flex flex-col justify-between">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-sm bg-[#111113] border border-[#B7A18D]/25 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4 text-[#B7A18D]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#A39B95]">
                {period === 'today' ? "Today's Bookings" : 'Scheduled Bookings'}
              </p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums tracking-tight font-mono">
                {metrics.scopedCount}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#C7C0BA] tabular-nums">
                {metrics.pendingCount} pending · {metrics.upcomingCount} upcoming
              </p>
            </div>
          </div>
          <SparklineWave
            id="sparkBookings"
            stroke="#9E556B"
            values={chartData.map((d) => d.bookings)}
          />
        </div>

        <div className="admin-card rounded-sm p-5 flex flex-col justify-between">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-sm bg-[#111113] border border-[#B7A18D]/25 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-[#B7A18D]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#A39B95]">Completed / Cancelled</p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums tracking-tight font-mono">
                {metrics.completedCount}{' '}
                <span className="text-base font-normal text-[#A39B95]">/ {metrics.cancelledCount}</span>
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#D98296] tabular-nums">
                {metrics.completionRate}% fulfillment rate
              </p>
            </div>
          </div>
          <SparklineWave
            id="sparkFulfillment"
            stroke="#713B4C"
            values={chartData.map((d) => Math.max(0, d.scheduled - d.collected + d.bookings * 500))}
          />
        </div>

        <div className="admin-card rounded-sm p-5 flex flex-col justify-between">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-sm bg-[#111113] border border-[#B7A18D]/25 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-[#B7A18D]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#A39B95]">Total Clients</p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums tracking-tight font-mono">
                {metrics.totalCustomers}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#B7A18D] tabular-nums">
                {metrics.newCustomers} active this month
              </p>
            </div>
          </div>
          <SparklineWave
            id="sparkClients"
            stroke="#B7A18D"
            values={chartData.map((d) => d.scheduled)}
          />
        </div>
      </div>

      {/* Middle Row: Bar Chart + Donut Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 admin-card rounded-sm p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm bg-[#111113] border border-[#B7A18D]/20 flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-[#B7A18D]" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Collected vs Scheduled Revenue</h2>
                <p className="text-[11px] text-[#87807A]">7-day studio revenue flow ({settings.currency})</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#D4CBC3]">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#B7A18D]" />
                Collected
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#D4CBC3]">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#713B4C]" />
                Scheduled
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(183, 161, 141, 0.12)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#87807A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#87807A' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(183, 161, 141, 0.06)' }}
                  contentStyle={{
                    backgroundColor: '#111113',
                    border: '1px solid rgba(183, 161, 141, 0.28)',
                    borderRadius: '2px',
                    color: '#F4F1EE',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="collected" name={`Collected (${settings.currency})`} fill="#B7A18D" radius={[2, 2, 0, 0]} maxBarSize={22} />
                <Bar dataKey="scheduled" name={`Scheduled (${settings.currency})`} fill="#713B4C" radius={[2, 2, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Category Breakdown Donut */}
        <div className="lg:col-span-5 admin-card rounded-sm p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm bg-[#111113] border border-[#B7A18D]/20 flex items-center justify-center">
                <PieChartIcon className="w-4 h-4 text-[#B7A18D]" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Bookings by Category</h2>
                <p className="text-[11px] text-[#87807A]">Service value distribution</p>
              </div>
            </div>
          </div>

          {categoryBreakdown.items.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-xs text-[#A39B95] text-center">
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
                        backgroundColor: '#111113',
                        border: '1px solid rgba(183, 161, 141, 0.28)',
                        borderRadius: '2px',
                        color: '#F4F1EE',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-base font-semibold text-white font-mono tabular-nums">
                    {formatCurrency(categoryBreakdown.grandTotal, settings.currency)}
                  </span>
                  <span className="text-[10px] text-[#87807A]">Booked Value</span>
                </div>
              </div>

              <div className="sm:col-span-6 space-y-2.5">
                {categoryBreakdown.items.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 min-w-0 text-[#D4CBC3]">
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
          <div className="flex items-center justify-between pb-3 border-b border-[#B7A18D]/12">
            <h2 className="text-sm font-semibold text-white">Atelier Insights</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="text-xs font-medium text-[#B7A18D] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3.5">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-sm bg-[#111113] border border-[#B7A18D]/20 flex items-center justify-center shrink-0">
                <TrendingUp className="w-3.5 h-3.5 text-[#B7A18D]" />
              </div>
              <div className="min-w-0 text-xs">
                <p className="font-medium text-white tabular-nums">
                  Collection rate is {metrics.collectionRate}% this period
                </p>
                <p className="text-[#A39B95] mt-0.5 tabular-nums">
                  {formatCurrency(metrics.netPaymentsTotal, settings.currency)} net payments recorded in ledger
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-sm bg-[#713B4C]/20 border border-[#713B4C]/45 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-3.5 h-3.5 text-[#D98296]" />
              </div>
              <div className="min-w-0 text-xs">
                <p className="font-medium text-white tabular-nums">
                  {metrics.pendingCount} pending confirmation{metrics.pendingCount === 1 ? '' : 's'}
                </p>
                <p className="text-[#A39B95] mt-0.5">
                  {metrics.pendingCount > 0
                    ? 'Review pending requests in Appointments to lock stylist slots.'
                    : 'All incoming bookings have been confirmed.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-sm bg-[#111113] border border-[#B7A18D]/20 flex items-center justify-center shrink-0">
                <Info className="w-3.5 h-3.5 text-[#B7A18D]" />
              </div>
              <div className="min-w-0 text-xs">
                <p className="font-medium text-white truncate">
                  {topService ? `Top category: ${topService.name}` : 'Catalog ready for bookings'}
                </p>
                <p className="text-[#A39B95] mt-0.5 tabular-nums">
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
          <div className="flex items-center justify-between pb-3 border-b border-[#B7A18D]/12">
            <h2 className="text-sm font-semibold text-white">Upcoming Appointments</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('appointments')}
              className="text-xs font-medium text-[#B7A18D] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {metrics.upcomingList.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#A39B95]">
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
                          ? 'bg-[#713B4C]/25 text-[#F4F1EE] border-[#713B4C]/55'
                          : 'bg-[#111113] text-[#B7A18D] border-[#B7A18D]/25'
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
                      <p className="text-[#A39B95] truncate tabular-nums">
                        {formatReadableDate(apt.dateStr)} · {formatMinutesToTime(apt.startMinutes)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono font-semibold text-white tabular-nums">
                      {formatCurrency(apt.totalAmount, settings.currency)}
                    </p>
                    <p className="text-[11px] text-[#B7A18D] capitalize">
                      {apt.status.replace('_', ' ')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Settlement Pipeline Target Card */}
        <div className="admin-card rounded-sm p-6 border-[#713B4C]/45 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#B7A18D]">
              <Target className="w-4 h-4" />
              <h2 className="text-sm font-semibold text-white">Settlement Pipeline</h2>
            </div>
            <p className="font-serif text-2xl font-normal text-white tracking-tight">
              {settings.salonName} Ledger
            </p>
            <p className="text-sm font-mono font-semibold text-white tabular-nums">
              {formatCurrency(metrics.scopedCollected, settings.currency)}{' '}
              <span className="text-[#A39B95] font-normal">
                / {formatCurrency(metrics.scopedScheduled, settings.currency)}
              </span>
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-2 bg-[#090909] border border-[#B7A18D]/15 overflow-hidden">
                <div
                  className="h-full bg-[#713B4C] transition-all"
                  style={{ width: `${Math.max(4, metrics.collectionRate)}%` }}
                />
              </div>
              <span className="text-xs font-mono font-semibold text-[#B7A18D] tabular-nums">
                {metrics.collectionRate}%
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#B7A18D]/12">
              <button
                type="button"
                onClick={() => onNavigateTab('payments')}
                className="text-xs font-medium text-[#B7A18D] hover:text-white transition-colors cursor-pointer"
              >
                Open Payments Ledger
              </button>
              <button
                type="button"
                onClick={onOpenWalkIn}
                className="px-3 py-1.5 rounded-sm bg-[#111113] border border-[#B7A18D]/25 hover:border-[#B7A18D] text-[#F4F1EE] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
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
