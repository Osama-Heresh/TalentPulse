import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  Check,
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  Plus,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react';
import { NAV_ITEMS } from '@/src/config/navigation';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import { updateUserPreferredLocale } from '@/src/services/tenantService';
import type { CompanyNotification, NavModuleId } from '@/src/types/domain';
import { Avatar, AvatarFallback, AvatarImage } from '@/src/components/ui/avatar';
import { Button } from '@/src/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';

interface AppShellProps {
  activeModule: NavModuleId;
  onSelectModule: (id: NavModuleId) => void;
  onStartNewCompany: () => void;
  onOpenPlatformConsole?: () => void;
  onReturnHome?: () => void;
  notifications: CompanyNotification[];
  onMarkNotificationRead: (id: string) => void;
  children: React.ReactNode;
}

export function AppShell({
  activeModule,
  onSelectModule,
  onStartNewCompany,
  onOpenPlatformConsole,
  onReturnHome,
  notifications,
  onMarkNotificationRead,
  children,
}: AppShellProps) {
  const { locale, toggleLocale, t } = useLocale();
  const isAr = locale === 'ar';
  const {
    firebaseUser,
    userProfile,
    memberships,
    activeCompany,
    effectiveRole,
    platformSession,
    entitlement,
    switchCompany,
    signOut,
  } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const canSeePlatformConsole =
    Boolean(onOpenPlatformConsole) &&
    (platformSession.isPlatformStaff || platformSession.canBootstrapOwner);
  const canOpenBilling = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const companyDisplayName =
    locale === 'ar' && activeCompany?.nameAr
      ? activeCompany.nameAr
      : activeCompany?.name || t.brand.name;

  const userDisplayName =
    userProfile?.displayName || firebaseUser?.displayName || firebaseUser?.email || 'User';

  const initials = userDisplayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const handleToggleLanguage = () => {
    const next = locale === 'en' ? 'ar' : 'en';
    toggleLocale();
    if (firebaseUser?.emailVerified) {
      void updateUserPreferredLocale(firebaseUser.uid, next).catch(() => {});
    }
  };

  const groups: Array<{
    key: 'intelligence' | 'organization' | 'performance' | 'administration';
    label: string;
  }> = [
    { key: 'intelligence', label: t.navGroups.intelligence },
    { key: 'organization', label: t.navGroups.organization },
    { key: 'performance', label: t.navGroups.performance },
    { key: 'administration', label: t.navGroups.administration },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#102B46] text-white">
      {/* Brand Lockup */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-[#168B74] flex items-center justify-center font-bold text-xs tracking-tight shrink-0">
            TP
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-none truncate">
              {t.brand.name}
            </p>
            <p className="text-[11px] text-slate-300 mt-1 truncate">
              {t.brand.subtitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="lg:hidden p-1.5 rounded-md text-slate-300 hover:bg-white/10 cursor-pointer"
          onClick={() => setMobileMenuOpen(false)}
          aria-label={t.common.close}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Active Tenant Switcher */}
      <div className="px-3.5 py-3 border-b border-white/10 shrink-0">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="w-full flex items-center justify-between gap-2.5 rounded-lg bg-white/8 hover:bg-white/12 px-3 py-2 text-start transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-md bg-white/15 flex items-center justify-center overflow-hidden shrink-0">
                  {activeCompany?.logoUrl ? (
                    <img
                      src={activeCompany.logoUrl}
                      alt={companyDisplayName}
                      className="h-full w-full object-contain p-0.5"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Building2 className="h-4 w-4 text-emerald-300" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {companyDisplayName}
                  </p>
                  <p className="text-[11px] text-slate-300 truncate">
                    {activeCompany ? t.industries[activeCompany.industry] : ''}
                  </p>
                </div>
              </div>
              <ChevronDown className="h-4 w-4 text-slate-300 shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-64" align="start">
            <DropdownMenuLabel>{t.topbar.switchCompany}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {memberships.map((m) => {
              const label = locale === 'ar' && m.companyNameAr ? m.companyNameAr : m.companyName;
              const isSelected = m.companyId === activeCompany?.id;
              return (
                <DropdownMenuItem
                  key={m.companyId}
                  onClick={() => void switchCompany(m.companyId)}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{label}</p>
                    <p className="text-xs text-slate-500 truncate">{t.roles[m.role].label}</p>
                  </div>
                  {isSelected && <Check className="h-4 w-4 text-[#168B74] shrink-0" />}
                </DropdownMenuItem>
              );
            })}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onStartNewCompany} className="text-[#168B74] font-medium">
              <Plus className="h-4 w-4" />
              {t.topbar.newCompany}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Navigation Modules */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => {
          const items = NAV_ITEMS.filter(
            (item) => item.group === group.key && item.allowedRoles.includes(effectiveRole),
          );
          if (items.length === 0) return null;
          return (
            <div key={group.key}>
              <p className="px-3 mb-2 text-[11px] font-semibold text-slate-400">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectModule(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[#168B74] text-white'
                          : 'text-slate-200 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate flex-1 text-start">{t.nav[item.id]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Role Footer */}
      <div className="p-4 border-t border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 text-xs text-slate-300">
          <Shield className="h-4 w-4 text-[#1AA68B] shrink-0" />
          <div className="min-w-0">
            <p className="text-[11px] text-slate-400">{t.topbar.myRole}</p>
            <p className="font-medium text-white truncate">{t.roles[effectiveRole].label}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 border-e border-slate-200">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#091829]/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full z-10 shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 truncate max-w-[200px]">
                {companyDisplayName}
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#102B46] truncate">
                {t.nav[activeModule]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {canSeePlatformConsole && (
              <Button
                variant="outline"
                size="sm"
                onClick={onOpenPlatformConsole}
                className="h-9 border-[#102B46]/30 text-[#102B46] hover:bg-slate-100"
              >
                <ShieldCheck className="h-4 w-4 text-[#168B74]" />
                <span className="hidden md:inline">
                  {isAr ? 'لوحة مالك المنصة' : 'Platform Console'}
                </span>
              </Button>
            )}

            {/* Language Switcher */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleToggleLanguage}
              className="h-9"
            >
              <Globe className="h-4 w-4 text-[#168B74]" />
              <span>{locale === 'en' ? t.common.arabic : t.common.english}</span>
            </Button>

            {/* Notifications Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="relative inline-flex items-center justify-center h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                  aria-label={t.topbar.notifications}
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#168B74] text-white text-[10px] font-semibold tabular-nums flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-80" align="end">
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>{t.topbar.notifications}</span>
                  <span className="tabular-nums text-slate-400">{notifications.length}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                  <div className="px-3 py-6 text-center text-xs text-slate-500">
                    {t.topbar.noNotifications}
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.slice(0, 5).map((notif) => {
                      const title = locale === 'ar' && notif.titleAr ? notif.titleAr : notif.title;
                      const body = locale === 'ar' && notif.bodyAr ? notif.bodyAr : notif.body;
                      return (
                        <DropdownMenuItem
                          key={notif.id}
                          onClick={() => {
                            if (!notif.read) onMarkNotificationRead(notif.id);
                            if (notif.targetModule) onSelectModule(notif.targetModule);
                          }}
                          className="flex flex-col items-start gap-1 py-2.5"
                        >
                          <div className="flex items-center justify-between w-full gap-2">
                            <span className="text-xs font-semibold text-[#102B46] truncate">
                              {title}
                            </span>
                            {!notif.read && (
                              <span className="text-[10px] font-medium text-[#168B74] shrink-0">
                                {t.topbar.markAllRead}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 line-clamp-2">{body}</p>
                        </DropdownMenuItem>
                      );
                    })}
                  </div>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => onSelectModule('notifications')}
                  className="justify-center text-xs font-medium text-[#168B74]"
                >
                  {t.topbar.viewAllNotifications}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User Profile Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white ps-1.5 pe-2.5 py-1 hover:bg-slate-50 cursor-pointer"
                >
                  <Avatar className="h-7 w-7">
                    {firebaseUser?.photoURL && (
                      <AvatarImage src={firebaseUser.photoURL} alt={userDisplayName} />
                    )}
                    <AvatarFallback>{initials || 'TP'}</AvatarFallback>
                  </Avatar>
                  <div className="hidden md:flex flex-col items-start text-start max-w-[140px]">
                    <span className="text-xs font-semibold text-[#102B46] truncate w-full">
                      {userDisplayName}
                    </span>
                    <span className="text-[11px] text-slate-500 truncate w-full">
                      {t.roles[effectiveRole].label}
                    </span>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-60" align="end">
                <DropdownMenuLabel>
                  <p className="text-xs font-semibold text-[#102B46] truncate">{userDisplayName}</p>
                  <p className="text-[11px] font-normal text-slate-500 truncate mt-0.5">
                    {firebaseUser?.email}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onSelectModule('company-settings')}>
                  {t.nav['company-settings']}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onStartNewCompany}>
                  {t.topbar.newCompany}
                </DropdownMenuItem>
                {onReturnHome && (
                  <DropdownMenuItem onClick={onReturnHome}>
                    <Globe className="h-4 w-4" />
                    {locale === 'ar' ? 'الموقع التعريفي الرئيسي' : 'Marketing Website'}
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut} className="text-red-600 focus:text-red-700">
                  <LogOut className="h-4 w-4" />
                  {t.common.signOut}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto space-y-5">
          {entitlement &&
            (entitlement.accessLevel !== 'full' || entitlement.usage.activeWarnings.length > 0) &&
            activeModule !== 'subscription-billing' && (
              <div
                className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
                  entitlement.accessLevel === 'restricted_read_export'
                    ? 'border-rose-300 bg-rose-50 text-rose-900'
                    : 'border-amber-300 bg-amber-50 text-amber-900'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <p className="font-medium">
                    {entitlement.accessLevel !== 'full'
                      ? isAr
                        ? entitlement.restrictionReasonAr
                        : entitlement.restrictionReason
                      : isAr
                        ? `تنبيه استهلاك الباقة (${entitlement.planNameAr}): تم بلوغ ${entitlement.usage.activeWarnings[0]?.thresholdPercent}% من حصة الاستخدام.`
                        : `Usage quota warning (${entitlement.planName}): reached ${entitlement.usage.activeWarnings[0]?.thresholdPercent}% threshold.`}
                  </p>
                </div>
                {canOpenBilling && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onSelectModule('subscription-billing')}
                  >
                    {isAr ? 'الاشتراك والفوترة' : 'Open Billing Portal'}
                  </Button>
                )}
              </div>
            )}
          {children}
        </main>
      </div>
    </div>
  );
}
