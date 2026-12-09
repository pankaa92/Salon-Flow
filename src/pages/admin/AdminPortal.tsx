import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  ChevronRight,
  CreditCard,
  Database,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Scissors,
  Search,
  Settings as SettingsIcon,
  Tag,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from '../../context/RouterContext';
import { useSalon } from '../../context/SalonContext';
import { initializeSampleSalonData } from '../../services/salonService';
import { formatCurrency, formatReadableDate, getTodayDateStr } from '../../utils/formatting';
import { AppointmentsTab } from './AppointmentsTab';
import { CustomersTab } from './CustomersTab';
import { AdminLogin } from './Login';
import { SalonLogo } from '../../components/common/SalonLogo';
import { GalleryTab, OffersTab, WebsiteContentTab } from './OffersGalleryContentTab';
import { OverviewTab } from './OverviewTab';
import { PaymentsTab } from './PaymentsTab';
import { ReportsTab, SettingsTab } from './ReportsSettingsTab';
import { ServicesTab } from './ServicesTab';
import { StaffTab } from './StaffTab';
import { useAdminData } from './useAdminData';

type AdminTabId =
  | 'overview'
  | 'appointments'
  | 'services'
  | 'staff'
  | 'customers'
  | 'payments'
  | 'offers'
  | 'gallery'
  | 'content'
  | 'reports'
  | 'settings';

const PRIMARY_NAV: { id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'appointments', label: 'Appointments', icon: Calendar },
  { id: 'services', label: 'Services', icon: Scissors },
  { id: 'staff', label: 'Staff & Hours', icon: UserCheck },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'offers', label: 'Offers', icon: Tag },
  { id: 'gallery', label: 'Gallery', icon: ImageIcon },
  { id: 'content', label: 'Website Content', icon: FileText },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
];

export const AdminPortal: React.FC = () => {
  const { user, authReady, isAdmin, profile, signOut } = useAuth();
  const { settings, isInitializedInFirestore, refreshCatalog } = useSalon();
  const { navigate } = useRouter();

  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [walkInTrigger, setWalkInTrigger] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedError, setSeedError] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const enabled = Boolean(authReady && user && isAdmin);
  const adminData = useAdminData(enabled);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const todayStr = getTodayDateStr(settings.timezone);
  const monthPrefix = todayStr.slice(0, 7);

  const sidebarMetrics = useMemo(() => {
    const pendingCount = adminData.appointments.filter((a) => a.status === 'pending').length;
    const monthApts = adminData.appointments.filter(
      (a) => a.dateStr.startsWith(monthPrefix) && a.status !== 'cancelled'
    );
    const monthScheduled = monthApts.reduce((s, a) => s + (a.totalAmount || 0), 0);
    const monthCollected = monthApts
      .filter((a) => a.paymentStatus !== 'refunded')
      .reduce((s, a) => s + (a.paidAmount || 0), 0);
    const collectionPct =
      monthScheduled > 0 ? Math.min(100, Math.round((monthCollected / monthScheduled) * 100)) : 0;

    return {
      pendingCount,
      monthCollected,
      monthScheduled,
      collectionPct,
    };
  }, [adminData.appointments, monthPrefix]);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return { apts: [], custs: [] };
    return {
      apts: adminData.appointments
        .filter(
          (a) =>
            a.customerName.toLowerCase().includes(q) ||
            a.bookingReference.toLowerCase().includes(q) ||
            a.staffName.toLowerCase().includes(q)
        )
        .slice(0, 4),
      custs: adminData.customers
        .filter(
          (c) =>
            c.fullName.toLowerCase().includes(q) ||
            c.phone.toLowerCase().includes(q) ||
            (c.email || '').toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [globalSearch, adminData.appointments, adminData.customers]);

  if (!authReady) {
    return (
      <div className="admin-portal admin-noir-bg min-h-screen flex items-center justify-center p-6">
        <p className="text-sm text-[#B7A18D]">Checking administrator session...</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <AdminLogin />;
  }

  const handleSeedDatabase = async () => {
    setSeeding(true);
    setSeedError(null);
    try {
      await initializeSampleSalonData();
      await Promise.all([refreshCatalog(true), adminData.reload()]);
    } catch (err) {
      setSeedError(err instanceof Error ? err.message : 'Unable to initialize salon data.');
    } finally {
      setSeeding(false);
    }
  };

  const handleOpenWalkIn = () => {
    setWalkInTrigger(true);
    setActiveTab('appointments');
  };

  const displayName = profile?.fullName || user.displayName || 'Owner';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderSidebarContent = (onAfterClick?: () => void) => (
    <>
      <div className="px-5 pt-6 pb-5 border-b border-[#B7A18D]/15">
        <p className="text-[10px] uppercase tracking-[0.22em] text-[#B7A18D] mb-2">
          Atelier Console
        </p>
        <SalonLogo
          salonName={settings.salonName}
          logoUrl={settings.logoUrl}
          variant="admin"
        />
      </div>

      <nav aria-label="Admin Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                onAfterClick?.();
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-sm text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'admin-active-nav text-white'
                  : 'text-[#A39B95] hover:bg-[#171719] hover:text-[#F4F1EE]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#B7A18D]' : 'text-[#87807A]'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {active && <ChevronRight className="w-3.5 h-3.5 text-[#B7A18D] shrink-0" />}
            </button>
          );
        })}

        <div className="my-3 border-t border-[#B7A18D]/15" />

        <button
          type="button"
          onClick={() => {
            setActiveTab('settings');
            onAfterClick?.();
          }}
          className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-sm text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'settings'
              ? 'admin-active-nav text-white'
              : 'text-[#A39B95] hover:bg-[#171719] hover:text-[#F4F1EE]'
          }`}
        >
          <span className="flex items-center gap-3">
            <SettingsIcon
              className={`w-4 h-4 shrink-0 ${activeTab === 'settings' ? 'text-[#B7A18D]' : 'text-[#87807A]'}`}
            />
            <span>Settings</span>
          </span>
          {activeTab === 'settings' && <ChevronRight className="w-3.5 h-3.5 text-[#B7A18D] shrink-0" />}
        </button>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-sm text-[13px] font-medium text-[#A39B95] hover:bg-[#171719] hover:text-[#F4F1EE] transition-colors cursor-pointer whitespace-nowrap"
        >
          <ExternalLink className="w-4 h-4 shrink-0 text-[#87807A]" />
          <span>View Public Site</span>
        </button>

        <button
          type="button"
          onClick={() => signOut()}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-sm text-[13px] font-medium text-[#A39B95] hover:bg-[#713B4C]/20 hover:text-[#F3D7E0] transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0 text-[#87807A]" />
          <span>Sign Out</span>
        </button>
      </nav>

      {/* Bottom Collection Summary Panel */}
      <div className="p-3.5 border-t border-[#B7A18D]/15">
        <div className="rounded-sm bg-[#171719] border border-[#B7A18D]/18 p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-sm bg-[#713B4C]/25 border border-[#B7A18D]/25 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4 text-[#B7A18D]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-white leading-snug">
                Monthly Collection
              </p>
              <p className="text-[11px] text-[#B7A18D] mt-0.5 tabular-nums">
                {sidebarMetrics.collectionPct}% settled
              </p>
            </div>
          </div>
          <div className="h-1.5 w-full bg-[#090909] border border-[#B7A18D]/15 overflow-hidden">
            <div
              className="h-full bg-[#713B4C] transition-all"
              style={{ width: `${Math.max(4, sidebarMetrics.collectionPct)}%` }}
            />
          </div>
          <p className="text-[11px] text-[#A39B95] font-mono tabular-nums">
            {formatCurrency(sidebarMetrics.monthCollected, settings.currency)} /{' '}
            {formatCurrency(sidebarMetrics.monthScheduled, settings.currency)}
          </p>
        </div>
      </div>
    </>
  );

  return (
    <div className="admin-portal admin-noir-bg min-h-screen flex relative overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#111113] border-r border-[#B7A18D]/15 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#090909]/80 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-[#111113] border-r border-[#B7A18D]/18 flex flex-col z-10">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-3 p-1.5 rounded-sm text-[#A39B95] hover:bg-[#171719] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarContent(() => setSidebarOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 relative z-10">
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-8 flex items-center justify-between gap-4 bg-[#090909]/92 backdrop-blur-md border-b border-[#B7A18D]/15">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              aria-label="Open admin menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-sm border border-[#B7A18D]/20 bg-[#171719] text-[#F4F1EE] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Live Global Search */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#87807A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                value={globalSearch}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search appointments, guests, refs..."
                className="w-full pl-10 pr-16 py-2 text-xs rounded-sm bg-[#171719] border border-[#B7A18D]/20 text-[#F4F1EE] placeholder:text-[#87807A] focus:border-[#B7A18D] focus:outline-none transition-colors"
              />
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-xs bg-[#090909] border border-[#B7A18D]/20 text-[10px] font-medium text-[#B7A18D] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                Ctrl + K
              </span>

              {searchFocused && globalSearch.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-2 rounded-sm bg-[#171719] border border-[#B7A18D]/25 shadow-2xl p-2 z-40 space-y-1">
                  {searchResults.apts.length === 0 && searchResults.custs.length === 0 ? (
                    <p className="px-3 py-3 text-xs text-[#A39B95]">
                      No matching bookings or guests found.
                    </p>
                  ) : (
                    <>
                      {searchResults.apts.map((apt) => (
                        <button
                          key={apt.id}
                          type="button"
                          onMouseDown={() => {
                            setActiveTab('appointments');
                            setGlobalSearch('');
                          }}
                          className="w-full text-left px-3 py-2 rounded-sm hover:bg-[#713B4C]/20 flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-white truncate">
                              {apt.customerName}{' '}
                              <span className="font-mono text-[#B7A18D] text-[11px]">
                                {apt.bookingReference}
                              </span>
                            </p>
                            <p className="text-[#A39B95] truncate">
                              {formatReadableDate(apt.dateStr)} · {apt.staffName}
                            </p>
                          </div>
                          <span className="text-[11px] text-[#C7C0BA] capitalize shrink-0">
                            {apt.status.replace('_', ' ')}
                          </span>
                        </button>
                      ))}
                      {searchResults.custs.map((cust) => (
                        <button
                          key={cust.id}
                          type="button"
                          onMouseDown={() => {
                            setActiveTab('customers');
                            setGlobalSearch('');
                          }}
                          className="w-full text-left px-3 py-2 rounded-sm hover:bg-[#713B4C]/20 flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-white truncate">{cust.fullName}</p>
                            <p className="text-[#A39B95] truncate">{cust.phone}</p>
                          </div>
                          <span className="text-[11px] text-[#B7A18D] shrink-0">Guest</span>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              title="Pending booking alerts"
              onClick={() => setActiveTab('appointments')}
              className="relative p-2.5 rounded-sm bg-[#171719] border border-[#B7A18D]/20 text-[#C7C0BA] hover:text-white hover:border-[#B7A18D]/60 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {sidebarMetrics.pendingCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-xs bg-[#713B4C] border border-[#B7A18D]/40 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {sidebarMetrics.pendingCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => Promise.all([refreshCatalog(true), adminData.reload()])}
              className="px-3.5 py-2 rounded-sm border border-[#B7A18D]/20 bg-[#171719] hover:border-[#B7A18D]/60 text-xs font-medium text-[#E5DFDA] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#B7A18D] ${adminData.loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-sm bg-[#171719] border border-[#B7A18D]/20 hover:border-[#B7A18D]/60 transition-colors cursor-pointer"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-xs object-cover border border-[#B7A18D]/40"
                />
              ) : (
                <span className="w-7 h-7 rounded-xs bg-[#713B4C] text-white text-[11px] font-semibold flex items-center justify-center">
                  {initials}
                </span>
              )}
              <span className="hidden sm:inline text-xs font-medium text-[#F4F1EE] max-w-[130px] truncate">
                {displayName}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {!isInitializedInFirestore && (
            <div className="admin-card rounded-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#713B4C]/60">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-sm bg-[#713B4C]/25 border border-[#B7A18D]/30 flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4 text-[#B7A18D]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Initialize Live Salon Database
                  </h3>
                  <p className="text-xs text-[#C7C0BA] mt-0.5">
                    Publish the starter SalonFlow services, stylists, gallery, offers, and hours to your live database so guests can book online immediately.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedDatabase}
                className="px-4 py-2.5 rounded-sm admin-btn-primary text-xs font-semibold shrink-0 cursor-pointer"
              >
                {seeding ? 'Initializing...' : 'Initialize Sample Data'}
              </button>
            </div>
          )}

          {(seedError || adminData.error) && (
            <div className="p-3.5 rounded-sm bg-[#713B4C]/20 border border-[#713B4C]/60 text-xs text-[#F3D7E0]">
              {seedError || adminData.error}
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewTab
              appointments={adminData.appointments}
              customers={adminData.customers}
              payments={adminData.payments}
              onNavigateTab={(tab) => setActiveTab(tab as AdminTabId)}
              onOpenWalkIn={handleOpenWalkIn}
            />
          )}

          {activeTab === 'appointments' && (
            <AppointmentsTab
              appointments={adminData.appointments}
              events={adminData.events}
              onReload={adminData.reload}
              showWalkInOnMount={walkInTrigger}
              onWalkInHandled={() => setWalkInTrigger(false)}
            />
          )}

          {activeTab === 'services' && <ServicesTab />}

          {activeTab === 'staff' && (
            <StaffTab
              leaves={adminData.leaves}
              appointments={adminData.appointments}
              onReload={adminData.reload}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersTab
              customers={adminData.customers}
              appointments={adminData.appointments}
              onReload={adminData.reload}
              onSync={adminData.syncCustomers}
            />
          )}

          {activeTab === 'payments' && (
            <PaymentsTab
              appointments={adminData.appointments}
              payments={adminData.payments}
              onReload={adminData.reload}
            />
          )}

          {activeTab === 'offers' && <OffersTab />}

          {activeTab === 'gallery' && <GalleryTab />}

          {activeTab === 'content' && <WebsiteContentTab />}

          {activeTab === 'reports' && (
            <ReportsTab
              appointments={adminData.appointments}
              payments={adminData.payments}
              notifications={adminData.notifications}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              profiles={adminData.profiles}
              invites={adminData.invites}
              onReload={adminData.reload}
            />
          )}
        </main>
      </div>
    </div>
  );
};
