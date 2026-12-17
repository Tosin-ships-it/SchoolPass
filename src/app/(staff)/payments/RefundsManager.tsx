'use client';

import React, { useMemo, useState, useTransition } from 'react';
import { confirmRefundAction, recordRefundAction } from './actions';

export interface RefundPaymentItem {
  id: string;
  internalReference: string;
  flutterwaveReference: string | null;
  studentName: string;
  studentNumber: string;
  amount: string;
  status: 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'REFUNDED';
  createdAt: string;
  refunds: {
    id: string;
    amount: string;
    status: 'PENDING' | 'CONFIRMED';
    createdAt: string;
  }[];
}

interface Props {
  initialPayments: RefundPaymentItem[];
}

function formatMoney(value: string | number): string {
  const num = Number(value);
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
}

export function RefundsManager({ initialPayments }: Props) {
  const [payments, setPayments] = useState<RefundPaymentItem[]>(initialPayments);
  const [search, setSearch] = useState('');
  const [activePayment, setActivePayment] = useState<RefundPaymentItem | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter(
      (p) =>
        p.studentName.toLowerCase().includes(q) ||
        p.studentNumber.toLowerCase().includes(q) ||
        p.internalReference.toLowerCase().includes(q) ||
        (p.flutterwaveReference ?? '').toLowerCase().includes(q)
    );
  }, [payments, search]);

  const openRefundModal = (payment: RefundPaymentItem) => {
    const refunded = payment.refunds.reduce((sum, r) => sum + Number(r.amount), 0);
    const remaining = Math.max(0, Number(payment.amount) - refunded);
    setActivePayment(payment);
    setRefundAmount(remaining.toFixed(2));
    setFeedback(null);
  };

  const handleRecordRefund = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePayment) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await recordRefundAction({
        paymentId: activePayment.id,
        amount: refundAmount,
      });

      if (!res.success || !res.refund) {
        setFeedback({ type: 'error', text: res.error || 'Unable to record refund.' });
        return;
      }

      const newRefund = {
        id: res.refund.id,
        amount: res.refund.amount,
        status: res.refund.status,
        createdAt: res.refund.createdAt,
      };

      setPayments((prev) =>
        prev.map((p) =>
          p.id === activePayment.id ? { ...p, refunds: [newRefund, ...p.refunds] } : p
        )
      );
      setActivePayment(null);
      setFeedback({
        type: 'success',
        text: 'Refund recorded as Pending. Confirm once Flutterwave completes the reversal.',
      });
    });
  };

  const handleConfirmRefund = (paymentId: string, refundId: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await confirmRefundAction(refundId);
      if (!res.success || !res.refund) {
        setFeedback({ type: 'error', text: res.error || 'Unable to confirm refund.' });
        return;
      }

      setPayments((prev) =>
        prev.map((p) => {
          if (p.id !== paymentId) return p;
          const updatedRefunds = p.refunds.map((r) =>
            r.id === refundId ? { ...r, status: 'CONFIRMED' as const } : r
          );
          const confirmedSum = updatedRefunds.reduce(
            (sum, r) => sum + (r.status === 'CONFIRMED' ? Number(r.amount) : 0),
            0
          );
          return {
            ...p,
            status: confirmedSum + 0.001 >= Number(p.amount) ? 'REFUNDED' : p.status,
            refunds: updatedRefunds,
          };
        })
      );
      setFeedback({ type: 'success', text: 'Refund confirmed.' });
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {feedback && (
        <div
          role="status"
          style={{
            padding: '12px 16px',
            borderRadius: '8px',
            backgroundColor:
              feedback.type === 'success'
                ? 'rgba(5, 150, 105, 0.1)'
                : 'var(--color-roles-error-container)',
            color:
              feedback.type === 'success'
                ? '#047857'
                : 'var(--color-roles-on-error-container)',
            border:
              feedback.type === 'success'
                ? '1px solid rgba(5, 150, 105, 0.25)'
                : '1px solid rgba(220, 38, 38, 0.25)',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {feedback.text}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by student, student number, or reference..."
          aria-label="Search online payments for refunds"
          style={{
            flex: '1 1 260px',
            maxWidth: '380px',
            height: '38px',
            padding: '0 12px',
            borderRadius: '8px',
            border: '1px solid var(--color-roles-outline-color)',
            backgroundColor: 'var(--color-roles-surface)',
            fontSize: '13px',
          }}
        />
        <span style={{ fontSize: '12.5px', color: 'var(--color-roles-on-surface-variant)' }}>
          {filtered.length} online payment{filtered.length === 1 ? '' : 's'}
        </span>
      </div>

      <div
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          borderRadius: '10px',
          overflow: 'hidden',
        }}
      >
        {filtered.length === 0 ? (
          <div
            style={{
              padding: '28px 20px',
              textAlign: 'center',
              color: 'var(--color-roles-on-surface-variant)',
              fontSize: '13px',
            }}
          >
            No verified online payments found.
          </div>
        ) : (
          filtered.map((payment, idx) => {
            const refundedTotal = payment.refunds.reduce(
              (sum, r) => sum + Number(r.amount),
              0
            );
            const remainingRefundable = Math.max(0, Number(payment.amount) - refundedTotal);

            return (
              <div
                key={payment.id}
                style={{
                  padding: '16px 18px',
                  borderTop: idx === 0 ? 'none' : '1px solid var(--color-roles-outline-variant)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '14.5px', fontWeight: 700 }}>
                        {payment.studentName}
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--color-roles-on-surface-variant)' }}>
                        ({payment.studentNumber})
                      </span>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor:
                            payment.status === 'REFUNDED'
                              ? 'rgba(217, 119, 6, 0.12)'
                              : 'rgba(5, 150, 105, 0.1)',
                          color: payment.status === 'REFUNDED' ? '#b45309' : '#047857',
                        }}
                      >
                        {payment.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--color-roles-on-surface-variant)' }}>
                      Ref: <code>{payment.internalReference}</code> &middot; Amount:{' '}
                      <strong>{formatMoney(payment.amount)}</strong> &middot;{' '}
                      {new Date(payment.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </div>
                  </div>

                  {remainingRefundable > 0.001 && (
                    <button
                      type="button"
                      onClick={() => openRefundModal(payment)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: '1px solid var(--color-roles-outline-color)',
                        backgroundColor: 'var(--color-roles-background)',
                        color: 'var(--color-roles-primary)',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Record Refund
                    </button>
                  )}
                </div>

                {payment.refunds.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--color-roles-background)',
                      border: '1px solid var(--color-roles-outline-variant)',
                    }}
                  >
                    {payment.refunds.map((refund) => (
                      <div
                        key={refund.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '8px',
                          fontSize: '12.5px',
                        }}
                      >
                        <span>
                          Refund of <strong>{formatMoney(refund.amount)}</strong> &middot; Status:{' '}
                          <strong>{refund.status}</strong>
                        </span>
                        {refund.status === 'PENDING' && (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleConfirmRefund(payment.id, refund.id)}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '6px',
                              border: 'none',
                              backgroundColor: 'var(--color-roles-primary)',
                              color: '#ffffff',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              cursor: isPending ? 'wait' : 'pointer',
                            }}
                          >
                            Confirm Flutterwave Refund
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {activePayment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-refund-title"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1000,
          }}
        >
          <form
            onSubmit={handleRecordRefund}
            style={{
              width: '100%',
              maxWidth: '420px',
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-color)',
              borderRadius: '14px',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.2)',
            }}
          >
            <h2 id="record-refund-title" style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>
              Record Refund
            </h2>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-roles-on-surface-variant)' }}>
              {activePayment.studentName} &middot; Ref <code>{activePayment.internalReference}</code>{' '}
              ({formatMoney(activePayment.amount)})
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="refund-amount-input" style={{ fontSize: '12.5px', fontWeight: 600 }}>
                Refund Amount (NGN)
              </label>
              <input
                id="refund-amount-input"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                style={{
                  height: '38px',
                  padding: '0 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-background)',
                  fontSize: '13px',
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setActivePayment(null)}
                style={{
                  height: '38px',
                  padding: '0 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-background)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                style={{
                  height: '38px',
                  padding: '0 18px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--color-roles-primary)',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: isPending ? 'wait' : 'pointer',
                }}
              >
                {isPending ? 'Saving...' : 'Save Pending Refund'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
