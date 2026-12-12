import React, { useMemo, useState } from 'react';
import { Bell, Check, CheckCheck, ExternalLink, Info, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import {
  NotConfiguredExternalNotificationAdapter,
  saveNotificationPreference,
} from '@/src/services/automationService';
import type {
  CompanyNotification,
  NavModuleId,
  NotificationCategory,
  NotificationPreferenceConfig,
  NotificationPriority,
  Role,
} from '@/src/types/domain';
import {
  ALL_SMART_NOTIFICATION_CATEGORIES,
  createDefaultNotificationPreference,
  normalizeNotificationCategory,
} from '@/src/utils/workflowEngine';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Label } from '@/src/components/ui/label';
import { Switch } from '@/src/components/ui/switch';

interface NotificationsModuleProps {
  notifications: CompanyNotification[];
  preferences: NotificationPreferenceConfig[];
  loading: boolean;
  onMarkRead: (id: string) => void | Promise<void>;
  onMarkAllRead: (ids: string[]) => void | Promise<void>;
  onNavigateToModule: (moduleId: NavModuleId) => void;
  onRefresh: () => void | Promise<void>;
}

const PRIORITY_STYLE: Record<NotificationPriority, string> = {
  urgent: 'text-red-700 font-semibold',
  high: 'text-amber-700 font-semibold',
  medium: 'text-[#102B46] font-medium',
  low: 'text-slate-500 font-medium',
};

export function NotificationsModule({
  notifications,
  preferences,
  loading,
  onMarkRead,
  onMarkAllRead,
  onNavigateToModule,
  onRefresh,
}: NotificationsModuleProps) {
  const { activeCompany, firebaseUser, activeMember, effectiveRole } = useAuth();
  const { locale, t } = useLocale();
  const isAr = locale === 'ar';
  const isAdmin = ['super_admin', 'company_owner', 'hr_manager'].includes(effectiveRole);

  const [unreadOnly, setUnreadOnly] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | NotificationCategory>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | NotificationPriority>('all');
  const [markingAll, setMarkingAll] = useState(false);

  // Preferences dialog state
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [prefScope, setPrefScope] = useState<'user_preference' | 'role_policy'>('user_preference');
  const [targetRole, setTargetRole] = useState<Role>('employee');
  const [enabledCategories, setEnabledCategories] = useState<NotificationCategory[]>(
    ALL_SMART_NOTIFICATION_CATEGORIES,
  );
  const [minPriority, setMinPriority] = useState<NotificationPriority>('low');
  const [inAppEnabled, setInAppEnabled] = useState(true);
  const [externalPref, setExternalPref] = useState<
    'none' | 'email_when_configured' | 'sms_when_configured'
  >('none');
  const [savingPrefs, setSavingPrefs] = useState(false);

  const visible = useMemo(() => {
    return notifications.filter((n) => {
      if (unreadOnly && n.read) return false;
      const normCat = normalizeNotificationCategory(n.category);
      if (categoryFilter !== 'all' && normCat !== categoryFilter) return false;
      const prio: NotificationPriority = n.priority || 'medium';
      if (priorityFilter !== 'all' && prio !== priorityFilter) return false;
      return true;
    });
  }, [notifications, unreadOnly, categoryFilter, priorityFilter]);

  const unreadVisibleIds = useMemo(
    () => visible.filter((n) => !n.read && !n.isDemo).map((n) => n.id),
    [visible],
  );

  const loadDraftIntoForm = (scope: 'user_preference' | 'role_policy', roleChoice: Role) => {
    const existing =
      scope === 'user_preference'
        ? preferences.find((p) => p.scope === 'user_preference' && p.userId === firebaseUser?.uid)
        : preferences.find((p) => p.scope === 'role_policy' && p.targetRole === roleChoice);
    const fallback = createDefaultNotificationPreference(activeCompany?.id || '', scope, {
      targetRole: roleChoice,
      userId: firebaseUser?.uid,
      updatedBy: firebaseUser?.uid || '',
    });
    const source = existing || fallback;
    setEnabledCategories(source.enabledCategories);
    setMinPriority(source.minimumPriority);
    setInAppEnabled(source.inAppEnabled);
    setExternalPref(source.externalChannelPreference);
  };

  const handleOpenPrefs = () => {
    setPrefScope('user_preference');
    loadDraftIntoForm('user_preference', targetRole);
    setPrefsOpen(true);
  };

  const handleMarkAll = async () => {
    if (unreadVisibleIds.length === 0) return;
    setMarkingAll(true);
    try {
      await onMarkAllRead(unreadVisibleIds);
      toast.success(t.notifications.allReadToast);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to mark notifications read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const toggleCategoryPref = (cat: NotificationCategory) => {
    setEnabledCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const handleSavePrefs = async () => {
    if (!activeCompany || !firebaseUser) return;
    setSavingPrefs(true);
    try {
      await saveNotificationPreference(
        activeCompany.id,
        {
          scope: prefScope,
          targetRole: prefScope === 'role_policy' ? targetRole : undefined,
          userId: prefScope === 'user_preference' ? firebaseUser.uid : undefined,
          enabledCategories:
            enabledCategories.length > 0 ? enabledCategories : ALL_SMART_NOTIFICATION_CATEGORIES,
          minimumPriority: minPriority,
          inAppEnabled,
          externalChannelPreference: externalPref,
        },
        {
          uid: firebaseUser.uid,
          actorName: activeMember?.displayName || firebaseUser.email || 'User',
          actorRole: effectiveRole,
        },
      );
      toast.success(t.notifications.preferencesSavedToast);
      setPrefsOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const getCategoryLabel = (cat: CompanyNotification['category']) => {
    const norm = normalizeNotificationCategory(cat);
    const map = t.notifications.categories as Record<string, string>;
    return map[norm] || cat;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102B46]">{t.notifications.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{t.notifications.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={unreadOnly ? 'accent' : 'outline'}
            size="sm"
            onClick={() => setUnreadOnly((prev) => !prev)}
            className="whitespace-nowrap shrink-0"
          >
            {t.notifications.unreadFilter}
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={unreadVisibleIds.length === 0 || markingAll}
            onClick={() => void handleMarkAll()}
            className="whitespace-nowrap shrink-0"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            {t.notifications.markAllRead}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleOpenPrefs}
            className="whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {t.notifications.preferencesBtn}
          </Button>
        </div>
      </div>

      {/* Category & Priority Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-600">
            {t.notifications.categoryFilterLabel}:
          </span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | NotificationCategory)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#102B46]"
          >
            <option value="all">{t.common.filterAll}</option>
            {ALL_SMART_NOTIFICATION_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {getCategoryLabel(cat)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-600">
            {t.notifications.priorityFilterLabel}:
          </span>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | NotificationPriority)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#102B46]"
          >
            <option value="all">{t.common.filterAll}</option>
            {(['urgent', 'high', 'medium', 'low'] as NotificationPriority[]).map((p) => (
              <option key={p} value={p}>
                {t.notifications.priorities[p]}
              </option>
            ))}
          </select>
        </div>

        <span className="ms-auto text-xs text-slate-500 tabular-nums">
          {visible.length} / {notifications.length}
        </span>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">{t.common.loading}</div>
          ) : visible.length === 0 ? (
            <div className="p-10 text-center">
              <div className="h-11 w-11 rounded-lg bg-slate-100 text-[#102B46] flex items-center justify-center mx-auto mb-3">
                <Bell className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-[#102B46]">{t.notifications.emptyTitle}</h2>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                {t.notifications.emptyDesc}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {visible.map((notif) => {
                const title = isAr && notif.titleAr ? notif.titleAr : notif.title;
                const body = isAr && notif.bodyAr ? notif.bodyAr : notif.body;
                const prio: NotificationPriority = notif.priority || 'medium';
                return (
                  <div
                    key={notif.id}
                    className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      notif.read ? 'bg-white' : 'bg-[#ECFDF8]/45'
                    }`}
                  >
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-medium text-[#102B46]">
                          {getCategoryLabel(notif.category)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={PRIORITY_STYLE[prio]}>
                          {t.notifications.priorities[prio]}
                        </span>
                        {!notif.read && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#168B74]">
                              {isAr ? 'غير مقروء' : 'Unread'}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-[#102B46]">{title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{body}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
                      {notif.targetModule && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (!notif.read && !notif.isDemo) {
                              void onMarkRead(notif.id);
                            }
                            onNavigateToModule(notif.targetModule!);
                          }}
                          className="whitespace-nowrap shrink-0"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {t.notifications.openRecord}
                        </Button>
                      )}

                      {!notif.read && !notif.isDemo && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void onMarkRead(notif.id)}
                          className="whitespace-nowrap shrink-0"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {t.notifications.markRead}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Notification Preferences Dialog */}
      <Dialog open={prefsOpen} onOpenChange={setPrefsOpen}>
        <DialogContent className="max-w-xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t.notifications.preferencesTitle}</DialogTitle>
            <DialogDescription>{t.notifications.preferencesDesc}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex items-start gap-2.5 text-xs text-slate-600">
              <Info className="h-4 w-4 text-[#102B46] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#102B46]">
                  {t.notifications.externalNoticeTitle} (
                  {NotConfiguredExternalNotificationAdapter.providerName})
                </p>
                <p className="mt-0.5 leading-relaxed">{t.notifications.externalNoticeBody}</p>
              </div>
            </div>

            {isAdmin && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">{t.briefings.reminders.scopeLabel}</Label>
                  <select
                    value={prefScope}
                    onChange={(e) => {
                      const next = e.target.value as 'user_preference' | 'role_policy';
                      setPrefScope(next);
                      loadDraftIntoForm(next, targetRole);
                    }}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    <option value="user_preference">{t.notifications.userPreferenceLabel}</option>
                    <option value="role_policy">{t.notifications.rolePolicyLabel}</option>
                  </select>
                </div>

                {prefScope === 'role_policy' && (
                  <div>
                    <Label className="text-xs">{t.topbar.myRole}</Label>
                    <select
                      value={targetRole}
                      onChange={(e) => {
                        const r = e.target.value as Role;
                        setTargetRole(r);
                        loadDraftIntoForm('role_policy', r);
                      }}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                    >
                      {(
                        [
                          'employee',
                          'supervisor',
                          'dept_manager',
                          'hr_manager',
                          'company_owner',
                        ] as Role[]
                      ).map((r) => (
                        <option key={r} value={r}>
                          {t.roles[r].label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
              <Label className="text-xs font-medium">{t.notifications.inAppChannelLabel}</Label>
              <Switch checked={inAppEnabled} onCheckedChange={setInAppEnabled} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">{t.notifications.minPriorityLabel}</Label>
                <select
                  value={minPriority}
                  onChange={(e) => setMinPriority(e.target.value as NotificationPriority)}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                >
                  {(['low', 'medium', 'high', 'urgent'] as NotificationPriority[]).map((p) => (
                    <option key={p} value={p}>
                      {t.notifications.priorities[p]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label className="text-xs">{t.notifications.externalChannelLabel}</Label>
                <select
                  value={externalPref}
                  onChange={(e) =>
                    setExternalPref(
                      e.target.value as 'none' | 'email_when_configured' | 'sms_when_configured',
                    )
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option value="none">{t.notifications.channels.none}</option>
                  <option value="email_when_configured">
                    {t.notifications.channels.email_when_configured}
                  </option>
                  <option value="sms_when_configured">
                    {t.notifications.channels.sms_when_configured}
                  </option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">{t.notifications.categoryFilterLabel}</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ALL_SMART_NOTIFICATION_CATEGORIES.map((cat) => {
                  const checked = enabledCategories.includes(cat);
                  return (
                    <label
                      key={cat}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs cursor-pointer"
                    >
                      <span>{getCategoryLabel(cat)}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategoryPref(cat)}
                        className="accent-[#168B74]"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPrefsOpen(false)}
              className="whitespace-nowrap shrink-0"
            >
              {t.common.cancel}
            </Button>
            <Button
              variant="accent"
              size="sm"
              disabled={savingPrefs}
              onClick={() => void handleSavePrefs()}
              className="whitespace-nowrap shrink-0"
            >
              {savingPrefs ? t.common.saving : t.notifications.savePreferencesBtn}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
