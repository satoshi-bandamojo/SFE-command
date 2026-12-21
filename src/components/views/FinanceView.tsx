import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  CurrencyCode,
  Expense,
  Invoice,
  Payment,
  Role,
  SFEDataStore,
} from '../../types/sfe';
import {
  computeFinancialSummary,
  convertToUsdExplicit,
  formatCurrency,
  formatShortDate,
} from '../../utils/calculations';
import { Modal } from '../shared/Modal';

interface FinanceViewProps {
  store: SFEDataStore;
  currentRole?: Role;
  onAddPayment: (payment: Omit<Payment, 'id'>) => void;
  onAddExpense: (expense: Omit<Expense, 'id'>) => void;
  onAddInvoice: (invoice: Omit<Invoice, 'id'>) => void;
}

export const FinanceView: React.FC<FinanceViewProps> = ({
  store,
  currentRole,
  onAddPayment,
  onAddExpense,
  onAddInvoice,
}) => {
  const [tab, setTab] = useState<'summary' | 'contracts' | 'invoices' | 'expenses'>('summary');
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);

  const [payForm, setPayForm] = useState({
    invoiceId: store.invoices.find((i) => i.status !== 'paid')?.id ?? store.invoices[0]?.id ?? '',
    amount: '',
    currency: 'USD' as CurrencyCode,
    recordedFxRateToUsd: '1735',
    receivedDate: '2026-12-20',
    method: 'Bank Transfer',
    reference: '',
  });

  const [expForm, setExpForm] = useState({
    title: '',
    category: 'operations' as Expense['category'],
    departmentId: 'dept-admin',
    amount: '',
    currency: 'USD' as CurrencyCode,
    recordedFxRateToUsd: '1735',
    incurredDate: '2026-12-20',
    vendor: '',
  });

  const [invForm, setInvForm] = useState({
    contractId: store.contracts.find((c) => c.status === 'signed')?.id ?? store.contracts[0]?.id ?? '',
    amount: '',
    currency: 'USD' as CurrencyCode,
    recordedFxRateToUsd: '1735',
    dueDate: '2027-01-20',
    description: '',
  });

  const fin = computeFinancialSummary(
    store.contracts,
    store.invoices,
    store.payments,
    store.expenses
  );

  const canViewSensitive = Boolean(currentRole?.canViewAllFinance);
  const visibleExpenses = store.expenses.filter((e) => !e.isSensitive || canViewSensitive);

  const renderUsdEq = (amount: number, currency: CurrencyCode, fx?: number) => {
    if (currency === 'USD') return formatCurrency(amount, 'USD');
    const converted = convertToUsdExplicit(amount, currency, fx);
    if (converted === null) return 'FX rate missing';
    return `${formatCurrency(converted, 'USD')} (@ ${fx?.toLocaleString()})`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Financial Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            USD &amp; MWK tracking with explicit exchange rates recorded per transaction. Demonstration figures only.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setExpenseModalOpen(true)}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            Log Expense
          </button>
          <button
            type="button"
            onClick={() => setInvoiceModalOpen(true)}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            Create Invoice
          </button>
          <button
            type="button"
            onClick={() => setPaymentModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Record Payment
          </button>
        </div>
      </div>

      {/* Explicit financial distinction strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-px bg-slate-200 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-800/90 rounded-lg overflow-hidden">
        {[
          { label: 'Expected / Pipeline', value: fin.opportunitiesUsd, muted: true },
          { label: 'Contracted', value: fin.signedContractsUsd },
          { label: 'Invoiced', value: fin.invoicedUsd },
          { label: 'Collected', value: fin.collectedUsd, tone: 'text-emerald-700 dark:text-emerald-400' },
          { label: 'Outstanding', value: fin.outstandingReceivablesUsd, tone: fin.outstandingReceivablesUsd > 0 ? 'text-amber-700 dark:text-amber-400' : undefined },
          { label: 'Expenses', value: fin.expensesUsd },
          { label: 'Net Operating', value: fin.netOperatingResultUsd, tone: fin.netOperatingResultUsd >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400' },
        ].map((item) => (
          <div key={item.label} className="bg-white dark:bg-[#0F1623] p-4">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.label}</p>
            <p className={`mt-1.5 font-mono tabular-nums text-lg font-semibold ${item.tone ?? (item.muted ? 'text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-slate-100')}`}>
              {formatCurrency(item.value, 'USD')}
            </p>
          </div>
        ))}
      </section>

      {/* Tabs */}
      <div className="inline-flex items-center p-1 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70">
        {([
          { id: 'summary', label: 'Client Summary' },
          { id: 'contracts', label: 'Contracts & Pipeline' },
          { id: 'invoices', label: 'Invoices & Payments' },
          { id: 'expenses', label: 'Expenses' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-white dark:bg-[#0F1623] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'summary' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                  <th className="py-3 px-5">Client</th>
                  <th className="py-3 px-4">Sector</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Invoiced (USD eq.)</th>
                  <th className="py-3 px-4 text-right">Collected (USD eq.)</th>
                  <th className="py-3 px-5 text-right">Balance Owed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                {store.clients.map((c) => {
                  const invUsd = store.invoices
                    .filter((i) => i.clientId === c.id && i.status !== 'draft')
                    .reduce((acc, i) => acc + (convertToUsdExplicit(i.amount, i.currency, i.recordedFxRateToUsd) ?? 0), 0);
                  const payUsd = store.payments
                    .filter((p) => p.clientId === c.id)
                    .reduce((acc, p) => acc + (convertToUsdExplicit(p.amount, p.currency, p.recordedFxRateToUsd) ?? 0), 0);
                  const owed = Math.max(0, invUsd - payUsd);
                  return (
                    <tr key={c.id}>
                      <td className="py-3.5 px-5 font-semibold text-slate-900 dark:text-slate-100">{c.name}</td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{c.sector}</td>
                      <td className="py-3.5 px-4 capitalize text-slate-500 dark:text-slate-400">{c.status}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatCurrency(invUsd, 'USD')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatCurrency(payUsd, 'USD')}
                      </td>
                      <td className={`py-3.5 px-5 text-right font-mono tabular-nums ${owed > 0 ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-slate-500'}`}>
                        {formatCurrency(owed, 'USD')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'contracts' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                  <th className="py-3 px-5">Contract / Opportunity</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4 text-right">Original Amount</th>
                  <th className="py-3 px-5 text-right">USD Equivalent (Recorded FX)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                {store.contracts.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3.5 px-5">
                      <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{c.code}</p>
                      <p className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{c.title}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {store.clients.find((cl) => cl.id === c.clientId)?.name}
                    </td>
                    <td className="py-3.5 px-4 capitalize text-slate-700 dark:text-slate-300">
                      {c.status.replace('_', ' ')}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">{c.paymentSchedule}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {formatCurrency(c.valueAmount, c.currency)}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {renderUsdEq(c.valueAmount, c.currency, c.recordedFxRateToUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'invoices' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Invoices
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                    <th className="py-3 px-5">Invoice</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Due Date</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-5 text-right">USD Eq.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                  {store.invoices.map((i) => (
                    <tr key={i.id}>
                      <td className="py-3 px-5">
                        <p className="font-mono font-medium text-slate-900 dark:text-slate-100">{i.number}</p>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5">{i.description}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {store.clients.find((c) => c.id === i.clientId)?.name}
                      </td>
                      <td className={`py-3 px-4 capitalize font-medium ${i.status === 'overdue' ? 'text-rose-600 dark:text-rose-400' : i.status === 'paid' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                        {i.status.replace('_', ' ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {formatShortDate(i.dueDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {formatCurrency(i.amount, i.currency)}
                      </td>
                      <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {renderUsdEq(i.amount, i.currency, i.recordedFxRateToUsd)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Collected Payments
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                    <th className="py-3 px-5">Reference</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4 text-right">Received</th>
                    <th className="py-3 px-5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                  {store.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-5 font-mono text-slate-900 dark:text-slate-100">{p.reference}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {store.clients.find((c) => c.id === p.clientId)?.name}
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{p.method}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {formatShortDate(p.receivedDate)}
                      </td>
                      <td className="py-3 px-5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                        {formatCurrency(p.amount, p.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'expenses' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                  <th className="py-3 px-5">Expense</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Vendor</th>
                  <th className="py-3 px-4 text-right">Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-5 text-right">USD Eq.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                {visibleExpenses.map((e) => (
                  <tr key={e.id}>
                    <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-slate-100">{e.title}</td>
                    <td className="py-3.5 px-4 capitalize text-slate-600 dark:text-slate-300">
                      {e.category.replace('_', ' ')}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">{e.vendor}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {formatShortDate(e.incurredDate)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {formatCurrency(e.amount, e.currency)}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {renderUsdEq(e.amount, e.currency, e.recordedFxRateToUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      <Modal open={paymentModalOpen} onClose={() => setPaymentModalOpen(false)} title="Record Collected Payment" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const inv = store.invoices.find((i) => i.id === payForm.invoiceId);
            const amt = Number(payForm.amount);
            if (!inv || !Number.isFinite(amt) || amt <= 0) return;
            const fx = payForm.currency === 'MWK' ? Number(payForm.recordedFxRateToUsd) : undefined;
            if (payForm.currency === 'MWK' && (!fx || fx <= 0)) return;
            onAddPayment({
              invoiceId: inv.id,
              clientId: inv.clientId,
              projectId: inv.projectId,
              amount: amt,
              currency: payForm.currency,
              recordedFxRateToUsd: fx,
              fxRateDate: payForm.currency === 'MWK' ? payForm.receivedDate : undefined,
              receivedDate: payForm.receivedDate,
              method: payForm.method,
              reference: payForm.reference.trim() || `PAY-${Date.now().toString().slice(-5)}`,
            });
            setPaymentModalOpen(false);
            setPayForm((p) => ({ ...p, amount: '', reference: '' }));
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="pay-inv" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Invoice
            </label>
            <select
              id="pay-inv"
              value={payForm.invoiceId}
              onChange={(e) => setPayForm({ ...payForm, invoiceId: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            >
              {store.invoices.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.number} · {formatCurrency(i.amount, i.currency)} ({i.status})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pay-amt" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Amount received
              </label>
              <input
                id="pay-amt"
                type="number"
                required
                min="1"
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
            <div>
              <label htmlFor="pay-cur" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Currency
              </label>
              <select
                id="pay-cur"
                value={payForm.currency}
                onChange={(e) => setPayForm({ ...payForm, currency: e.target.value as CurrencyCode })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                <option value="USD">USD</option>
                <option value="MWK">MWK</option>
              </select>
            </div>
          </div>
          {payForm.currency === 'MWK' && (
            <div>
              <label htmlFor="pay-fx" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Explicit exchange rate (MWK per 1 USD)
              </label>
              <input
                id="pay-fx"
                type="number"
                required
                min="1"
                value={payForm.recordedFxRateToUsd}
                onChange={(e) => setPayForm({ ...payForm, recordedFxRateToUsd: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pay-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Date received
              </label>
              <input
                id="pay-date"
                type="date"
                value={payForm.receivedDate}
                onChange={(e) => setPayForm({ ...payForm, receivedDate: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
            <div>
              <label htmlFor="pay-ref" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Reference
              </label>
              <input
                id="pay-ref"
                type="text"
                value={payForm.reference}
                onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })}
                placeholder="WT-..."
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setPaymentModalOpen(false)} className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer">
              Save Payment
            </button>
          </div>
        </form>
      </Modal>

      {/* Log Expense Modal */}
      <Modal open={expenseModalOpen} onClose={() => setExpenseModalOpen(false)} title="Log Business Expense" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const amt = Number(expForm.amount);
            if (!expForm.title.trim() || !Number.isFinite(amt) || amt <= 0) return;
            const fx = expForm.currency === 'MWK' ? Number(expForm.recordedFxRateToUsd) : undefined;
            if (expForm.currency === 'MWK' && (!fx || fx <= 0)) return;
            onAddExpense({
              title: expForm.title.trim(),
              category: expForm.category,
              departmentId: expForm.departmentId,
              amount: amt,
              currency: expForm.currency,
              recordedFxRateToUsd: fx,
              fxRateDate: expForm.currency === 'MWK' ? expForm.incurredDate : undefined,
              incurredDate: expForm.incurredDate,
              vendor: expForm.vendor.trim() || 'Unspecified vendor',
              isSensitive: expForm.category === 'compensation',
            });
            setExpenseModalOpen(false);
            setExpForm((p) => ({ ...p, title: '', amount: '', vendor: '' }));
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="exp-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Expense description
            </label>
            <input
              id="exp-title"
              type="text"
              required
              value={expForm.title}
              onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="exp-amt" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Amount
              </label>
              <input
                id="exp-amt"
                type="number"
                required
                min="1"
                value={expForm.amount}
                onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
            <div>
              <label htmlFor="exp-cur" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Currency
              </label>
              <select
                id="exp-cur"
                value={expForm.currency}
                onChange={(e) => setExpForm({ ...expForm, currency: e.target.value as CurrencyCode })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                <option value="USD">USD</option>
                <option value="MWK">MWK</option>
              </select>
            </div>
          </div>
          {expForm.currency === 'MWK' && (
            <div>
              <label htmlFor="exp-fx" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Explicit exchange rate (MWK per 1 USD)
              </label>
              <input
                id="exp-fx"
                type="number"
                required
                min="1"
                value={expForm.recordedFxRateToUsd}
                onChange={(e) => setExpForm({ ...expForm, recordedFxRateToUsd: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="exp-cat" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                id="exp-cat"
                value={expForm.category}
                onChange={(e) => setExpForm({ ...expForm, category: e.target.value as Expense['category'] })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                <option value="infrastructure">Infrastructure</option>
                <option value="operations">Operations</option>
                <option value="legal_admin">Legal / Admin</option>
                <option value="sales">Sales</option>
                <option value="equipment">Equipment</option>
                <option value="compensation">Compensation</option>
              </select>
            </div>
            <div>
              <label htmlFor="exp-vendor" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Vendor
              </label>
              <input
                id="exp-vendor"
                type="text"
                value={expForm.vendor}
                onChange={(e) => setExpForm({ ...expForm, vendor: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setExpenseModalOpen(false)} className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer">
              Save Expense
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Invoice Modal */}
      <Modal open={invoiceModalOpen} onClose={() => setInvoiceModalOpen(false)} title="Create Client Invoice" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const contract = store.contracts.find((c) => c.id === invForm.contractId);
            const amt = Number(invForm.amount);
            if (!contract || !Number.isFinite(amt) || amt <= 0) return;
            const fx = invForm.currency === 'MWK' ? Number(invForm.recordedFxRateToUsd) : undefined;
            if (invForm.currency === 'MWK' && (!fx || fx <= 0)) return;
            onAddInvoice({
              number: `INV-2026-0${store.invoices.length + 22}`,
              contractId: contract.id,
              clientId: contract.clientId,
              projectId: contract.projectId,
              amount: amt,
              currency: invForm.currency,
              recordedFxRateToUsd: fx,
              fxRateDate: invForm.currency === 'MWK' ? '2026-12-20' : undefined,
              issueDate: '2026-12-20',
              dueDate: invForm.dueDate,
              status: 'issued',
              description: invForm.description.trim() || `Milestone invoice — ${contract.title}`,
            });
            setInvoiceModalOpen(false);
            setInvForm((p) => ({ ...p, amount: '', description: '' }));
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="inv-ctr" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Contract
            </label>
            <select
              id="inv-ctr"
              value={invForm.contractId}
              onChange={(e) => setInvForm({ ...invForm, contractId: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            >
              {store.contracts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="inv-amt" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Amount
              </label>
              <input
                id="inv-amt"
                type="number"
                required
                min="1"
                value={invForm.amount}
                onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
            <div>
              <label htmlFor="inv-cur" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Currency
              </label>
              <select
                id="inv-cur"
                value={invForm.currency}
                onChange={(e) => setInvForm({ ...invForm, currency: e.target.value as CurrencyCode })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                <option value="USD">USD</option>
                <option value="MWK">MWK</option>
              </select>
            </div>
          </div>
          {invForm.currency === 'MWK' && (
            <div>
              <label htmlFor="inv-fx" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Explicit exchange rate (MWK per 1 USD)
              </label>
              <input
                id="inv-fx"
                type="number"
                required
                min="1"
                value={invForm.recordedFxRateToUsd}
                onChange={(e) => setInvForm({ ...invForm, recordedFxRateToUsd: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          )}
          <div>
            <label htmlFor="inv-desc" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Description
            </label>
            <input
              id="inv-desc"
              type="text"
              value={invForm.description}
              onChange={(e) => setInvForm({ ...invForm, description: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setInvoiceModalOpen(false)} className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer">
              Issue Invoice
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
