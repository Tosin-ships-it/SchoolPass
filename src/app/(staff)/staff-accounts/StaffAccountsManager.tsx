'use client';

import React, { useMemo, useState, useTransition } from 'react';
import {
  createStaffAccountAction,
  deleteStaffAccountAction,
  resetStaffPasswordAction,
  revokeStaffSessionsAction,
  updateStaffAccountAccessAction,
} from './actions';

export interface StaffAccountRow {
  id: string;
  name: string;
  email: string;
  role: 'STAFF' | 'ADMIN';
  isFrontDesk: boolean;
  createdAt: string;
}

interface Props {
  initialAccounts: StaffAccountRow[];
  currentAdminId: string;
}

type RoleFilter = 'ALL' | 'ADMIN' | 'FRONT_DESK' | 'STAFF';
const PAGE_SIZE = 6;

export function StaffAccountsManager({ initialAccounts, currentAdminId }: Props) {
  const [accounts, setAccounts] = useState<StaffAccountRow[]>(initialAccounts);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  // Create Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'STAFF' | 'ADMIN'>('STAFF');
  const [newIsFrontDesk, setNewIsFrontDesk] = useState(false);

  // Password Reset Modal
  const [resetTarget, setResetTarget] = useState<StaffAccountRow | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (roleFilter === 'ADMIN' && acc.role !== 'ADMIN') return false;
      if (roleFilter === 'FRONT_DESK' && (acc.role === 'ADMIN' || !acc.isFrontDesk)) return false;
      if (roleFilter === 'STAFF' && (acc.role === 'ADMIN' || acc.isFrontDesk)) return false;
      if (!q) return true;
      return acc.name.toLowerCase().includes(q) || acc.email.toLowerCase().includes(q);
    });
  }, [accounts, search, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedAccounts = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await createStaffAccountAction({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        isFrontDesk: newRole === 'STAFF' ? newIsFrontDesk : false,
      });

      if (!res.success || !res.staffId) {
        setFeedback({ type: 'error', text: res.error || 'Unable to create staff account.' });
        return;
      }

      setAccounts((prev) => [
        {
          id: res.staffId!,
          name: newName.trim(),
          email: newEmail.trim().toLowerCase(),
          role: newRole,
          isFrontDesk: newRole === 'STAFF' ? newIsFrontDesk : false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);

      setShowCreateModal(false);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('STAFF');
      setNewIsFrontDesk(false);
      setFeedback({ type: 'success', text: 'Staff account created.' });
    });
  };

  const handleToggleFrontDesk = (row: StaffAccountRow) => {
    setFeedback(null);
    const nextFrontDesk = !row.isFrontDesk;
    startTransition(async () => {
      const res = await updateStaffAccountAccessAction({
        staffId: row.id,
        role: row.role,
        isFrontDesk: nextFrontDesk,
      });
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error || 'Unable to update access.' });
        return;
      }
      setAccounts((prev) =>
        prev.map((a) => (a.id === row.id ? { ...a, isFrontDesk: nextFrontDesk } : a))
      );
      setFeedback({
        type: 'success',
        text: `${row.name} ${nextFrontDesk ? 'granted' : 'revoked'} Front Desk access.`,
      });
    });
  };

  const handleToggleAdminRole = (row: StaffAccountRow) => {
    setFeedback(null);
    const nextRole: 'STAFF' | 'ADMIN' = row.role === 'ADMIN' ? 'STAFF' : 'ADMIN';
    startTransition(async () => {
      const res = await updateStaffAccountAccessAction({
        staffId: row.id,
        role: nextRole,
        isFrontDesk: nextRole === 'ADMIN' ? false : row.isFrontDesk,
      });
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error || 'Unable to update role.' });
        return;
      }
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === row.id
            ? { ...a, role: nextRole, isFrontDesk: nextRole === 'ADMIN' ? false : a.isFrontDesk }
            : a
        )
      );
      setFeedback({ type: 'success', text: `${row.name} updated to ${nextRole}.` });
    });
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await resetStaffPasswordAction({
        staffId: resetTarget.id,
        newPassword: resetPassword,
      });
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error || 'Unable to reset password.' });
        return;
      }
      const targetName = resetTarget.name;
      setResetTarget(null);
      setResetPassword('');
      setFeedback({
        type: 'success',
        text: `Password reset for ${targetName}. All active sessions invalidated.`,
      });
    });
  };

  const handleRevokeSessions = (row: StaffAccountRow) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await revokeStaffSessionsAction(row.id);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error || 'Unable to revoke sessions.' });
        return;
      }
      setFeedback({ type: 'success', text: `Active sessions revoked for ${row.name}.` });
    });
  };

  const handleDelete = (row: StaffAccountRow) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteStaffAccountAction(row.id);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error || 'Unable to delete account.' });
        return;
      }
      setAccounts((prev) => prev.filter((a) => a.id !== row.id));
      setFeedback({ type: 'success', text: `Deleted account for ${row.name}.` });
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

      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', flex: '1 1 420px' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by staff name or email..."
            aria-label="Search staff accounts"
            style={{
              flex: '1 1 220px',
              maxWidth: '300px',
              height: '38px',
              padding: '0 12px',
              borderRadius: '8px',
              border: '1px solid var(--color-roles-outline-color)',
              backgroundColor: 'var(--color-roles-surface)',
              color: 'var(--color-roles-on-surface)',
              fontSize: '13px',
            }}
          />

          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as RoleFilter);
                setPage(1);
              }}
              aria-label="Filter by role"
              style={{
                height: '38px',
                padding: '0 34px 0 12px',
                borderRadius: '8px',
                border: '1px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-surface)',
                color: 'var(--color-roles-on-surface)',
                fontSize: '13px',
                appearance: 'none',
                WebkitAppearance: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="ALL">All roles ({accounts.length})</option>
              <option value="ADMIN">Admin</option>
              <option value="FRONT_DESK">Front Desk</option>
              <option value="STAFF">Teaching Staff</option>
            </select>
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                position: 'absolute',
                right: '12px',
                pointerEvents: 'none',
                color: 'var(--color-roles-on-surface-variant)',
              }}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setShowCreateModal(true);
          }}
          style={{
            height: '38px',
            padding: '0 16px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: 'var(--color-roles-primary)',
            color: '#ffffff',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          + Add Staff Account
        </button>
      </div>

      {/* Staff List */}
      <div
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          borderRadius: '12px',
          overflow: 'hidden',
        }}
      >
        {paginatedAccounts.length === 0 ? (
          <div
            style={{
              padding: '32px 20px',
              textAlign: 'center',
              color: 'var(--color-roles-on-surface-variant)',
              fontSize: '13px',
            }}
          >
            No staff accounts match your search.
          </div>
        ) : (
          paginatedAccounts.map((row, idx) => {
            const isSelf = row.id === currentAdminId;
            const roleLabel =
              row.role === 'ADMIN' ? 'Admin' : row.isFrontDesk ? 'Front Desk' : 'Teaching Staff';

            return (
              <div
                key={row.id}
                style={{
                  padding: '14px 18px',
                  borderTop: idx === 0 ? 'none' : '1px solid var(--color-roles-outline-variant)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: '220px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '14.5px', fontWeight: 700 }}>{row.name}</span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        backgroundColor:
                          row.role === 'ADMIN'
                            ? 'rgba(79, 70, 229, 0.1)'
                            : row.isFrontDesk
                              ? 'rgba(2, 132, 199, 0.1)'
                              : 'rgba(8, 126, 139, 0.08)',
                        color:
                          row.role === 'ADMIN'
                            ? '#4338ca'
                            : row.isFrontDesk
                              ? '#0369a1'
                              : 'var(--color-roles-primary)',
                      }}
                    >
                      {roleLabel}
                    </span>
                    {isSelf && (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: 'var(--color-roles-on-surface-variant)',
                        }}
                      >
                        (You)
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '12.5px', color: 'var(--color-roles-on-surface-variant)' }}>
                    {row.email}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  {row.role === 'STAFF' && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggleFrontDesk(row)}
                      style={{
                        minWidth: '132px',
                        height: '32px',
                        padding: '0 10px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '6px',
                        border: '1px solid var(--color-roles-outline-color)',
                        backgroundColor: 'var(--color-roles-background)',
                        color: 'var(--color-roles-on-surface)',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: isPending ? 'wait' : 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {row.isFrontDesk ? 'Revoke Front Desk' : 'Grant Front Desk'}
                    </button>
                  )}

                  {!isSelf && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggleAdminRole(row)}
                      style={{
                        minWidth: '132px',
                        height: '32px',
                        padding: '0 10px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '6px',
                        border: '1px solid var(--color-roles-outline-color)',
                        backgroundColor: 'var(--color-roles-background)',
                        color: 'var(--color-roles-primary)',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: isPending ? 'wait' : 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {row.role === 'ADMIN' ? 'Demote to Staff' : 'Make Admin'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setResetTarget(row);
                      setResetPassword('');
                    }}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid var(--color-roles-outline-color)',
                      backgroundColor: 'var(--color-roles-background)',
                      color: 'var(--color-roles-on-surface)',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Reset Password
                  </button>

                  {!isSelf && (
                    <>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleRevokeSessions(row)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '6px',
                          border: '1px solid var(--color-roles-outline-color)',
                          backgroundColor: 'var(--color-roles-background)',
                          color: 'var(--color-roles-on-surface-variant)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: isPending ? 'wait' : 'pointer',
                        }}
                      >
                        Sign Out Devices
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(row)}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '6px',
                          border: '1px solid rgba(220, 38, 38, 0.3)',
                          backgroundColor: 'rgba(220, 38, 38, 0.06)',
                          color: '#b91c1c',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: isPending ? 'wait' : 'pointer',
                        }}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {filtered.length > PAGE_SIZE && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            fontSize: '12.5px',
            color: 'var(--color-roles-on-surface-variant)',
          }}
        >
          <span>
            Showing {startIndex + 1}&ndash;{Math.min(startIndex + PAGE_SIZE, filtered.length)} of{' '}
            {filtered.length}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-surface)',
                color: 'var(--color-roles-on-surface)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage <= 1 ? 0.5 : 1,
              }}
            >
              Previous
            </button>
            <span style={{ fontWeight: 600 }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-surface)',
                color: 'var(--color-roles-on-surface)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage >= totalPages ? 0.5 : 1,
              }}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Create Staff Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-staff-title"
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
            onSubmit={handleCreate}
            style={{
              width: '100%',
              maxWidth: '480px',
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 id="create-staff-title" style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>
                New Staff Account
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-roles-on-surface-variant)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="staff-name" style={{ fontSize: '12.5px', fontWeight: 600 }}>
                Full Name
              </label>
              <input
                id="staff-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Amina Bello"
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="staff-email" style={{ fontSize: '12.5px', fontWeight: 600 }}>
                Email Address
              </label>
              <input
                id="staff-email"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="amina@school.ng"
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="staff-password" style={{ fontSize: '12.5px', fontWeight: 600 }}>
                Temporary Password
              </label>
              <input
                id="staff-password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, include a special character"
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="staff-role" style={{ fontSize: '12.5px', fontWeight: 600 }}>
                Account Role
              </label>
              <select
                id="staff-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as 'STAFF' | 'ADMIN')}
                style={{
                  height: '38px',
                  padding: '0 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-background)',
                  fontSize: '13px',
                }}
              >
                <option value="STAFF">Staff</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>

            {newRole === 'STAFF' && (
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={newIsFrontDesk}
                  onChange={(e) => setNewIsFrontDesk(e.target.checked)}
                />
                Grant Front Desk access (student intake &amp; read-only fee lookup)
              </label>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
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
                {isPending ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-staff-pw-title"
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
            onSubmit={handleResetPasswordSubmit}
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
            <h2 id="reset-staff-pw-title" style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>
              Reset Password for {resetTarget.name}
            </h2>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-roles-on-surface-variant)' }}>
              Setting a new password immediately invalidates all active sessions for this account.
            </p>
            <input
              type="password"
              required
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              placeholder="New password (min 8 chars + special char)"
              aria-label="New password"
              style={{
                height: '38px',
                padding: '0 12px',
                borderRadius: '8px',
                border: '1px solid var(--color-roles-outline-color)',
                backgroundColor: 'var(--color-roles-background)',
                fontSize: '13px',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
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
                {isPending ? 'Saving...' : 'Reset Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
