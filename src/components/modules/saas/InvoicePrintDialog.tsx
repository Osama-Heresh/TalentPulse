import React from 'react';
import { Printer } from 'lucide-react';
import { useLocale } from '@/src/contexts/LocaleContext';
import type { BillingInvoice } from '@/src/types/domain';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';

interface InvoicePrintDialogProps {
  invoice: BillingInvoice | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  platformInfo?: {
    legalName?: string;
    legalNameAr?: string;
    billingEmail?: string;
    supportEmail?: string;
    supportPhone?: string;
  };
}

export function InvoicePrintDialog({
  invoice,
  open,
  onOpenChange,
  platformInfo,
}: InvoicePrintDialogProps) {
  const { locale, dir } = useLocale();
  const isAr = locale === 'ar';

  if (!invoice) return null;

  const isCreditNote = invoice.documentType === 'credit_note';
  const issuerName = isAr
    ? platformInfo?.legalNameAr || 'شركة نبض المواهب لذكاء القوى العاملة'
    : platformInfo?.legalName || 'TalentPulse Workforce Intelligence Ltd.';
  const customerName = isAr && invoice.companyNameAr ? invoice.companyNameAr : invoice.companyName;
  const planDisplay = isAr && invoice.planNameAr ? invoice.planNameAr : invoice.planName;

  const modeLabel =
    invoice.paymentMode === 'verified_live'
      ? isAr
        ? 'بوابة دفع موثقة'
        : 'Verified Live Gateway'
      : invoice.paymentMode === 'test'
        ? isAr
          ? 'وضع الاختبار'
          : 'Test Mode'
        : isAr
          ? 'دفع يدوي / حوالة بنكية'
          : 'Manual / Bank Transfer';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto print-report-sheet" dir={dir}>
        <DialogHeader className="no-print">
          <DialogTitle className="text-base text-[#102B46]">
            {isCreditNote
              ? isAr
                ? 'إشعار دائن / استرداد'
                : 'Credit Note'
              : isAr
                ? 'فاتورة اشتراك رسمية'
                : 'Official Subscription Invoice'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 text-slate-800">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-[#102B46] text-white flex items-center justify-center font-bold text-xs">
                  TP
                </div>
                <div>
                  <p className="text-sm font-bold text-[#102B46]">{issuerName}</p>
                  <p className="text-[11px] text-slate-500">
                    {platformInfo?.billingEmail || 'billing@talentpulse.app'}
                    {platformInfo?.supportPhone ? ` · ${platformInfo.supportPhone}` : ''}
                  </p>
                </div>
              </div>
            </div>

            <div className="text-start sm:text-end space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#168B74]">
                {isCreditNote
                  ? isAr
                    ? 'إشعار دائن'
                    : 'CREDIT NOTE'
                  : isAr
                    ? 'فاتورة ضريبية / تجارية'
                    : 'INVOICE'}
              </p>
              <p className="text-lg font-bold font-mono text-[#102B46] tabular-nums">
                {invoice.invoiceNumber}
              </p>
              <div className="flex flex-wrap sm:justify-end gap-1.5 pt-1">
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold uppercase">
                  {invoice.status}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                  {modeLabel}
                </span>
                {invoice.isDemo && (
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-bold">
                    DEMO
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Bill To & Dates */}
          <div className="grid sm:grid-cols-2 gap-5 text-xs">
            <div className="space-y-1 rounded-lg bg-slate-50 p-3.5 border border-slate-100">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">
                {isAr ? 'مفوتر إلى' : 'Billed To'}
              </p>
              <p className="text-sm font-bold text-[#102B46]">{customerName}</p>
              {invoice.billingEmail && <p className="text-slate-600">{invoice.billingEmail}</p>}
              {invoice.billingAddress && <p className="text-slate-600">{invoice.billingAddress}</p>}
              {invoice.country && <p className="text-slate-500">{invoice.country}</p>}
              {invoice.taxNumber && (
                <p className="text-slate-600 font-mono">
                  {isAr ? 'الرقم الضريبي:' : 'Tax ID:'} {invoice.taxNumber}
                </p>
              )}
            </div>

            <div className="space-y-1.5 rounded-lg bg-slate-50 p-3.5 border border-slate-100 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-500">{isAr ? 'تاريخ الإصدار' : 'Issue Date'}</span>
                <span className="font-semibold text-[#102B46]">{invoice.issueDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{isAr ? 'تاريخ الاستحقاق' : 'Due Date'}</span>
                <span className="font-semibold text-[#102B46]">{invoice.dueDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{isAr ? 'الباقة' : 'Subscription Plan'}</span>
                <span className="font-semibold text-[#102B46]">
                  {planDisplay} ({invoice.billingInterval})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{isAr ? 'فترة التغطية' : 'Service Period'}</span>
                <span className="font-medium text-slate-700">
                  {invoice.periodStart} → {invoice.periodEnd}
                </span>
              </div>
              {invoice.paymentReference && (
                <div className="flex justify-between">
                  <span className="text-slate-500">{isAr ? 'مرجع السداد' : 'Payment Ref'}</span>
                  <span className="font-mono font-medium text-[#168B74]">
                    {invoice.paymentReference}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Line Items */}
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs">
              <thead className="bg-[#102B46] text-white">
                <tr>
                  <th className="py-2.5 px-3 text-start font-semibold">
                    {isAr ? 'الوصف' : 'Description'}
                  </th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الكمية' : 'Qty'}</th>
                  <th className="py-2.5 px-3 text-end font-semibold">
                    {isAr ? 'سعر الوحدة' : 'Unit Price'}
                  </th>
                  <th className="py-2.5 px-3 text-end font-semibold">{isAr ? 'الإجمالي' : 'Amount'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 tabular-nums">
                {invoice.lineItems.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-3 px-3 font-medium text-[#102B46]">
                      {isAr && item.descriptionAr ? item.descriptionAr : item.description}
                    </td>
                    <td className="py-3 px-3 text-end text-slate-600">{item.quantity}</td>
                    <td className="py-3 px-3 text-end text-slate-600">
                      {item.unitPrice.toFixed(2)} {invoice.currency}
                    </td>
                    <td className="py-3 px-3 text-end font-semibold text-[#102B46]">
                      {item.amount.toFixed(2)} {invoice.currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-full sm:w-72 space-y-2 text-xs tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>{isAr ? 'المجموع الفرعي' : 'Subtotal'}</span>
                <span>
                  {invoice.subtotal.toFixed(2)} {invoice.currency}
                </span>
              </div>
              {invoice.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{isAr ? 'الخصم' : 'Discount'}</span>
                  <span>
                    -{invoice.discountAmount.toFixed(2)} {invoice.currency}
                  </span>
                </div>
              )}
              {(invoice.taxRatePercent > 0 || invoice.taxAmount > 0) && (
                <div className="flex justify-between text-slate-600">
                  <span>
                    {invoice.taxLabel || (isAr ? 'الضريبة' : 'Tax')} ({invoice.taxRatePercent}%)
                  </span>
                  <span>
                    {invoice.taxAmount.toFixed(2)} {invoice.currency}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-[#102B46]">
                <span>{isCreditNote ? (isAr ? 'صافي الإشعار الدائن' : 'Credit Total') : isAr ? 'الإجمالي المستحق' : 'Total Amount'}</span>
                <span>
                  {invoice.totalAmount.toFixed(2)} {invoice.currency}
                </span>
              </div>
            </div>
          </div>

          {invoice.notes && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
              <span className="font-semibold text-[#102B46]">{isAr ? 'ملاحظات: ' : 'Notes: '}</span>
              {isAr && invoice.notesAr ? invoice.notesAr : invoice.notes}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 no-print pt-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            {isAr ? 'إغلاق' : 'Close'}
          </Button>
          <Button variant="accent" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            {isAr ? 'طباعة / حفظ كـ PDF' : 'Print / Save PDF'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
