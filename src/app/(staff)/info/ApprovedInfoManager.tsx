'use client';

import React, { useMemo, useState, useTransition } from 'react';
import {
  saveApprovedInfoAction,
  toggleApprovedInfoActiveAction,
} from './actions';

export interface ApprovedInfoRow {
  id: string;
  category: string;
  title: string;
  content: string;
  isActive: boolean;
  version: number;
  updatedAt: string;
  passageCount: number;
}

interface Props {
  initialItems: ApprovedInfoRow[];
}

const DEFAULT_CATEGORIES = [
  'School Hours',
  'Uniform Policy',
  'Calendar & Term Dates',
  'Fee Policy',
  'Pickup & Gate Policy',
  'PTA & Announcements',
  'General FAQ',
];

const PAGE_SIZE = 6;

function buildPreview(content: string, maxLength = 130): string {
  const normalized = content.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength).trimEnd()}...`;
}

export function ApprovedInfoManager({ initialItems }: Props) {
  const [items, setItems] = useState<ApprovedInfoRow[]>(initialItems);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const availableCategories = useMemo(() => {
    const set = new Set<string>(items.map((item) => item.category).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const openCreateForm = () => {
    setEditingId(null);
    setCategory(DEFAULT_CATEGORIES[0]);
    setTitle('');
    setContent('');
    setIsActive(true);
    setFeedback(null);
    setShowForm(true);
  };

  const openEditForm = (row: ApprovedInfoRow) => {
    setEditingId(row.id);
    setCategory(row.category);
    setTitle(row.title);
    setContent(row.content);
    setIsActive(row.isActive);
    setFeedback(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await saveApprovedInfoAction({
        id: editingId ?? undefined,
        category,
        title,
        content,
        isActive,
      });

      if (!res.success) {
        setFeedback({ type: 'error', text: res.error || 'Unable to save entry.' });
        return;
      }

      const nowIso = new Date().toISOString();
      if (editingId) {
        setItems((prev) =>
          prev.map((item) =>
            item.id === editingId
              ? {
                  ...item,
                  category: category.trim(),
                  title: title.trim(),
                  content: content.trim(),
                  isActive,
                  version: item.version + 1,
                  updatedAt: nowIso,
                }
              : item
          )
        );
      } else {
        setItems((prev) => [
          {
            id: `temp-${Date.now()}`,
            category: category.trim(),
            title: title.trim(),
            content: content.trim(),
            isActive,
            version: 1,
            updatedAt: nowIso,
            passageCount: 1,
          },
          ...prev,
        ]);
        setPage(1);
      }

      closeForm();
      setFeedback({
        type: 'success',
        text: res.embeddingSynced
          ? 'Approved school information saved and synced for Ask the School.'
          : 'Approved school information saved. Embeddings will update when the AI provider is available.',
      });
    });
  };

  const handleToggleActive = (row: ApprovedInfoRow) => {
    setFeedback(null);
    const nextActive = !row.isActive;
    startTransition(async () => {
      const res = await toggleApprovedInfoActiveAction(row.id, nextActive);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error || 'Unable to update status.' });
        return;
      }
      setItems((prev) =>
        prev.map((item) => (item.id === row.id ? { ...item, isActive: nextActive } : item))
      );
    });
  };

  const trimmed = search.trim().toLowerCase();
  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) {
        return false;
      }
      if (statusFilter === 'ACTIVE' && !item.isActive) {
        return false;
      }
      if (statusFilter === 'INACTIVE' && item.isActive) {
        return false;
      }
      if (!trimmed) return true;
      return (
        item.title.toLowerCase().includes(trimmed) ||
        item.category.toLowerCase().includes(trimmed) ||
        item.content.toLowerCase().includes(trimmed)
      );
    });
  }, [items, categoryFilter, statusFilter, trimmed]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedItems = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <style>{`
        .sp-aim-m-only {
          display: none;
        }
        @media (max-width: 640px) {
          .sp-aim-d-only {
            display: none !important;
          }
          .sp-aim-m-only {
            display: inline !important;
          }
          .sp-aim-filters {
            flex: 1 1 100% !important;
            gap: 8px !important;
          }
          .sp-aim-search {
            flex: 1 1 100% !important;
            max-width: none !important;
            font-size: 13px !important;
          }
          .sp-aim-select {
            flex: 1 1 0 !important;
            min-width: 0 !important;
            font-size: 12.5px !important;
          }
          .sp-aim-add-btn {
            padding: 0 14px !important;
            font-size: 12.5px !important;
          }
          .sp-aim-card {
            padding: 14px !important;
          }
          .sp-aim-card-body {
            flex: 1 1 100% !important;
            min-width: 0 !important;
          }
          .sp-aim-card-preview {
            overflow-wrap: anywhere !important;
            word-break: break-word !important;
          }
          .sp-aim-card-actions {
            justify-content: flex-start !important;
            flex-wrap: wrap !important;
          }
        }
      `}</style>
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

      {/* Filter & Action Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div
          className="sp-aim-filters"
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            flex: '1 1 520px',
          }}
        >
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title, category, or content..."
            aria-label="Search approved school information"
            className="sp-aim-search"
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
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="sp-aim-select"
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
              <option value="ALL">All categories</option>
              {availableCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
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

          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE');
                setPage(1);
              }}
              aria-label="Filter by status"
              className="sp-aim-select"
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
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active only</option>
              <option value="INACTIVE">Inactive only</option>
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
          className="sp-aim-add-btn"
          onClick={openCreateForm}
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
            whiteSpace: 'nowrap',
          }}
        >
          <span className="sp-aim-d-only">+ Add Approved Info</span>
          <span className="sp-aim-m-only">+ Add Info</span>
        </button>
      </div>

      {/* Compact Scannable List */}
      <div
        style={{
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          borderRadius: '12px',
          overflow: 'hidden',
        }}
      >
        {paginatedItems.length === 0 ? (
          <div
            style={{
              padding: '32px 20px',
              textAlign: 'center',
              color: 'var(--color-roles-on-surface-variant)',
              fontSize: '13px',
            }}
          >
            No approved school information entries match your filters.
          </div>
        ) : (
          paginatedItems.map((row, idx) => {
            const isExpanded = expandedId === row.id;
            const updatedLabel = new Date(row.updatedAt).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <article
                key={row.id}
                className="sp-aim-card"
                style={{
                  padding: '14px 18px',
                  borderTop: idx === 0 ? 'none' : '1px solid var(--color-roles-outline-variant)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div className="sp-aim-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 320px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: 'rgba(8, 126, 139, 0.08)',
                          color: 'var(--color-roles-primary)',
                        }}
                      >
                        {row.category}
                      </span>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: row.isActive
                            ? 'rgba(5, 150, 105, 0.1)'
                            : 'var(--color-roles-background)',
                          color: row.isActive
                            ? '#047857'
                            : 'var(--color-roles-on-surface-variant)',
                        }}
                      >
                        {row.isActive ? 'Active' : 'Inactive'}
                      </span>
                      <span style={{ fontSize: '11.5px', color: 'var(--color-roles-on-surface-variant)' }}>
                        Updated {updatedLabel}
                      </span>
                    </div>

                    <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: 700 }}>
                      {row.title}
                    </h3>

                    {!isExpanded && (
                      <p
                        className="sp-aim-card-preview"
                        style={{
                          margin: 0,
                          fontSize: '12.5px',
                          color: 'var(--color-roles-on-surface-variant)',
                          lineHeight: 1.45,
                        }}
                      >
                        {buildPreview(row.content)}
                      </p>
                    )}
                  </div>

                  <div className="sp-aim-card-actions" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : row.id)}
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
                      {isExpanded ? 'Hide' : 'View'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(row)}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '6px',
                        border: '1px solid var(--color-roles-outline-color)',
                        backgroundColor: 'var(--color-roles-background)',
                        color: 'var(--color-roles-primary)',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggleActive(row)}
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
                      {row.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div
                    style={{
                      marginTop: '4px',
                      padding: '12px 14px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--color-roles-background)',
                      border: '1px solid var(--color-roles-outline-variant)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <p
                      className="sp-aim-card-preview"
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        lineHeight: 1.6,
                        color: 'var(--color-roles-on-surface)',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {row.content}
                    </p>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: 'var(--color-roles-on-surface-variant)',
                      }}
                    >
                      Version {row.version} &middot; {row.passageCount} indexed passage
                      {row.passageCount === 1 ? '' : 's'}
                    </div>
                  </div>
                )}
              </article>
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

      {/* Focused Create / Edit Modal */}
      {showForm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="approved-info-modal-title"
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
            onSubmit={handleSubmit}
            style={{
              width: '100%',
              maxWidth: '640px',
              maxHeight: '90dvh',
              overflowY: 'auto',
              backgroundColor: 'var(--color-roles-surface)',
              border: '1px solid var(--color-roles-outline-color)',
              borderRadius: '14px',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h2 id="approved-info-modal-title" style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>
                {editingId ? 'Edit Approved School Info' : 'New Approved School Info'}
              </h2>
              <button
                type="button"
                onClick={closeForm}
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

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label htmlFor="info-category" style={{ fontSize: '12.5px', fontWeight: 600 }}>
                  Category
                </label>
                <input
                  id="info-category"
                  list="approved-info-categories"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  style={{
                    height: '38px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-roles-outline-color)',
                    backgroundColor: 'var(--color-roles-background)',
                    fontSize: '13px',
                  }}
                />
                <datalist id="approved-info-categories">
                  {DEFAULT_CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label htmlFor="info-title" style={{ fontSize: '12.5px', fontWeight: 600 }}>
                  Title
                </label>
                <input
                  id="info-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. School Opening & Closing Hours"
                  required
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
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="info-content" style={{ fontSize: '12.5px', fontWeight: 600 }}>
                Approved Content (used by Ask the School)
              </label>
              <textarea
                id="info-content"
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Enter official, approved school information only. Never include private student data."
                required
                style={{
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-roles-outline-color)',
                  backgroundColor: 'var(--color-roles-background)',
                  fontFamily: 'inherit',
                  fontSize: '13px',
                  lineHeight: 1.55,
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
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
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Active (searchable by Ask the School)
              </label>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={closeForm}
                  style={{
                    height: '38px',
                    padding: '0 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-roles-outline-color)',
                    backgroundColor: 'var(--color-roles-background)',
                    color: 'var(--color-roles-on-surface)',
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
                    opacity: isPending ? 0.65 : 1,
                  }}
                >
                  {isPending ? 'Saving & Syncing...' : editingId ? 'Update Entry' : 'Save Entry'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
