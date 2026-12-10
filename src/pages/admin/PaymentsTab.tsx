import React, { useMemo, useState } from 'react';
import { Receipt, RotateCcw, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSalon } from '../../context/SalonContext';
import { recordPaymentAdmin } from '../../services/salonService';
import { Appointment, PaymentMethod, PaymentRecord } from '../../types/salon';
import { formatCurrency } from '../../utils/formatting';

interface PaymentsTabProps {
  appointments: Appointment[];
  payments: PaymentRecord[];
  onReload: () => Promise<void>;
}

export const PaymentsTab: React.FC<PaymentsTabProps> = ({
  appointments,
  payments,
  onReload,
}) => {
  const { user } = useAuth();
  const { settings } = useSalon();

  const [selectedApt, setSelectedApt] = useState<Appointment | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('upi');
  const [txRef, setTxRef] = useState('');
  const [notes, setNotes] = useState('');
  const [isRefund, setIsRefund] = useState(false);

  const [receiptPayment, setReceiptPayment] = useState<PaymentRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unpaidOrPartial = useMemo(
    () =>
      appointments.filter(
        (a) =>
          a.status !== 'cancelled' &&
          (a.paymentStatus === 'unpaid' || a.paymentStatus === 'partially_paid')
      ),
    [appointments]
  );

  const openPaymentModal = (apt: Appointment, refundMode = false) => {
    setSelectedApt(apt);
    setIsRefund(refundMode);
    const balance = Math.max(0, apt.totalAmount - (apt.paidAmount || 0));
    setAmount(String(refundMode ? apt.paidAmount || 0 : balance));
    setMethod('upi');
    setTxRef('');
    setNotes('');
  };

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApt) return;
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await recordPaymentAdmin({
        appointment: selectedApt,
        amount: numAmount,
        paymentMethod: method,
        isRefund,
        transactionReference: txRef,
        notes,
        actorEmail: user?.email || 'admin',
      });
      setSelectedApt(null);
      await onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record payment.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-white">Payments &amp; Ledger</h2>
        <p className="text-xs text-[#96ABA2] mt-0.5">
          Record Cash, UPI, Card, or Online payments, track partial balances, issue refunds, and generate receipts.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-sm bg-[#6B2737]/25 border border-[#9E475B]/60 text-xs text-[#F6CFD7]">
          {error}
        </div>
      )}

      {/* Pending Balances */}
      <div className="admin-card rounded-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D4B883]/16">
          <h3 className="text-sm font-semibold text-white">Pending Balances</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#132620] text-[#D4B883] border-b border-[#D4B883]/18">
              <tr>
                <th className="py-3.5 px-4 font-medium">Booking</th>
                <th className="py-3.5 px-4 font-medium">Customer</th>
                <th className="py-3.5 px-4 font-medium text-right">Total</th>
                <th className="py-3.5 px-4 font-medium text-right">Paid</th>
                <th className="py-3.5 px-4 font-medium text-right">Balance Due</th>
                <th className="py-3.5 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4B883]/12">
              {unpaidOrPartial.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#96ABA2]">
                    All active appointments are settled.
                  </td>
                </tr>
              ) : (
                unpaidOrPartial.map((apt) => {
                  const due = Math.max(0, apt.totalAmount - (apt.paidAmount || 0));
                  return (
                    <tr key={apt.id} className="hover:bg-[#142822]/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono tabular-nums text-[#D4B883]">{apt.bookingReference}</td>
                      <td className="py-3.5 px-4 font-medium text-white">{apt.customerName}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#D2DDD7]">
                        {formatCurrency(apt.totalAmount, settings.currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#96ABA2]">
                        {formatCurrency(apt.paidAmount || 0, settings.currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-[#E3BE7A]">
                        {formatCurrency(due, settings.currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openPaymentModal(apt, false)}
                          className="px-3.5 py-1.5 rounded-sm admin-btn-primary text-xs font-medium cursor-pointer"
                        >
                          Record Payment
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment History */}
      <div className="admin-card rounded-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D4B883]/16 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Payment History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#132620] text-[#D4B883] border-b border-[#D4B883]/18">
              <tr>
                <th className="py-3.5 px-4 font-medium">Booking Ref</th>
                <th className="py-3.5 px-4 font-medium">Customer</th>
                <th className="py-3.5 px-4 font-medium">Method</th>
                <th className="py-3.5 px-4 font-medium">Type</th>
                <th className="py-3.5 px-4 font-medium text-right">Amount</th>
                <th className="py-3.5 px-4 font-medium text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4B883]/12">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#96ABA2]">
                    No payment transactions recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-[#142822]/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#D4B883]">{pay.bookingReference}</td>
                    <td className="py-3.5 px-4 font-medium text-white">{pay.customerName}</td>
                    <td className="py-3.5 px-4 uppercase text-[#D2DDD7]">{pay.paymentMethod}</td>
                    <td className={`py-3.5 px-4 capitalize font-medium ${pay.paymentStatus === 'refunded' ? 'text-[#E598A8]' : 'text-[#6ED3A5]'}`}>
                      {pay.paymentStatus}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white">
                      {pay.paymentStatus === 'refunded' ? '−' : ''}
                      {formatCurrency(pay.amount, settings.currency)}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setReceiptPayment(pay)}
                        className="px-2.5 py-1 rounded-sm bg-[#0A1612] border border-[#D4B883]/25 hover:border-[#D4B883] text-[#E2ECE7] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Receipt className="w-3 h-3" /> Receipt
                      </button>
                      {pay.paymentStatus === 'paid' && (
                        <button
                          type="button"
                          onClick={() => {
                            const apt = appointments.find((a) => a.id === pay.appointmentId);
                            if (apt) openPaymentModal(apt, true);
                          }}
                          className="px-2.5 py-1 rounded-sm bg-[#6B2737]/25 border border-[#9E475B]/55 hover:border-[#D4B883]/60 text-[#F6CFD7] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {selectedApt && (
        <div className="fixed inset-0 z-50 bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRecord}
            className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/28 max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                {isRefund ? 'Record Refund' : 'Record Payment'} ({selectedApt.bookingReference})
              </h3>
              <button
                type="button"
                onClick={() => setSelectedApt(null)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#96ABA2] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Amount ({settings.currency}) *</label>
              <input
                type="number"
                min={1}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Payment Method *</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              >
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="online">Online</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Transaction Reference</label>
              <input
                type="text"
                value={txRef}
                onChange={(e) => setTxRef(e.target.value)}
                placeholder="UPI Ref / Card Auth ID"
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedApt(null)}
                className="px-4 py-2 rounded-sm border border-[#D4B883]/25 bg-[#0A1612] text-[#E2ECE7] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium cursor-pointer"
              >
                {busy ? 'Saving...' : isRefund ? 'Issue Refund' : 'Save Payment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptPayment && (
        <div className="fixed inset-0 z-50 bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0F1E19] print:bg-white rounded-sm border border-[#D4B883]/28 print:border-slate-300 max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#D4B883]/18 print:border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-semibold text-white print:text-black">{settings.salonName}</h3>
                <p className="text-[11px] text-[#96ABA2] print:text-slate-600">{settings.address}</p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptPayment(null)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#96ABA2] hover:text-white print:hidden cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs space-y-2 text-[#E2ECE7] print:text-slate-900">
              <div className="flex justify-between">
                <span className="text-[#96ABA2]">Receipt ID</span>
                <span className="font-mono text-[#D4B883] print:text-black">{receiptPayment.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#96ABA2]">Booking Ref</span>
                <span className="font-mono">{receiptPayment.bookingReference}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#96ABA2]">Guest</span>
                <span>{receiptPayment.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#96ABA2]">Method</span>
                <span className="uppercase">{receiptPayment.paymentMethod}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#D4B883]/18 print:border-slate-200 font-semibold text-sm text-white print:text-black">
                <span>{receiptPayment.paymentStatus === 'refunded' ? 'Refunded' : 'Amount Paid'}</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(receiptPayment.amount, settings.currency)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-sm admin-btn-primary text-xs font-medium print:hidden cursor-pointer"
            >
              Print Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
