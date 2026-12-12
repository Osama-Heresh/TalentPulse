import React from 'react';
import { CheckCircle2, Layers, Shield } from 'lucide-react';
import { MODULE_CAPABILITIES, NAV_ITEMS } from '@/src/config/navigation';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLocale } from '@/src/contexts/LocaleContext';
import type { NavModuleId } from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';

interface ModuleFoundationViewProps {
  moduleId: NavModuleId;
  onNavigate: (id: NavModuleId) => void;
}

export function ModuleFoundationView({ moduleId, onNavigate }: ModuleFoundationViewProps) {
  const { activeCompany } = useAuth();
  const { locale, t } = useLocale();

  const navConfig = NAV_ITEMS.find((item) => item.id === moduleId);
  const Icon = navConfig?.icon || Layers;
  const capabilities = MODULE_CAPABILITIES[moduleId][locale];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#168B74] mb-1">{t.foundation.stageTag}</p>
          <h1 className="text-2xl font-bold text-[#102B46] flex items-center gap-2.5">
            <Icon className="h-6 w-6 text-[#102B46]" />
            {t.nav[moduleId]}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {activeCompany ? activeCompany.name : t.brand.name}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={() => onNavigate('departments')}>
            {t.foundation.goToDepartments}
          </Button>
          <Button variant="default" size="sm" onClick={() => onNavigate('executive-dashboard')}>
            {t.foundation.goToDashboard}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>{t.foundation.capabilitiesTitle}</CardTitle>
            <CardDescription>{t.foundation.readinessTitle}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <ul className="space-y-3">
              {capabilities.map((cap, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-[#168B74] shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{cap}</span>
                </li>
              ))}
            </ul>

            <div className="border-t border-slate-200 pt-4 text-xs text-slate-500 leading-relaxed">
              {t.foundation.readinessBody}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#102B46]" />
              {t.foundation.permissionsTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100">
            {(navConfig?.allowedRoles || []).map((roleKey) => (
              <div key={roleKey} className="py-2.5">
                <p className="text-xs font-semibold text-[#102B46]">{t.roles[roleKey].label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{t.roles[roleKey].scope}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
