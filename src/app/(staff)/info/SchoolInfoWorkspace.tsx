'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApprovedInfoManager, type ApprovedInfoRow } from './ApprovedInfoManager';
import {
  AnswerReportsManager,
  type AnswerReportRow,
} from '../reports/AnswerReportsManager';

export type SchoolInfoTab = 'info' | 'reports';

interface Props {
  initialItems: ApprovedInfoRow[];
  initialReports: AnswerReportRow[];
  initialTab?: SchoolInfoTab;
}

export function SchoolInfoWorkspace({
  initialItems,
  initialReports,
  initialTab = 'info',
}: Props) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SchoolInfoTab>(initialTab);

  const openReportsCount = initialReports.filter((r) => r.status === 'OPEN').length;

  const handleSelectTab = (tab: SchoolInfoTab) => {
    setActiveTab(tab);
    const nextUrl = tab === 'reports' ? '/info?tab=reports' : '/info';
    router.replace(nextUrl, { scroll: false });
  };

  return (
    <div className="sp-info-workspace" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <style>{`
        @media (max-width: 640px) {
          .sp-info-workspace {
            gap: 14px !important;
          }
          .sp-info-tablist {
            width: 100% !important;
            box-sizing: border-box !important;
            gap: 4px !important;
          }
          .sp-info-tab {
            flex: 1 1 0 !important;
            justify-content: center !important;
            padding: 7px 10px !important;
            font-size: 12px !important;
            gap: 6px !important;
            white-space: nowrap !important;
          }
        }
      `}</style>
      <div
        role="tablist"
        aria-label="School information sections"
        className="sp-info-tablist"
        style={{
          display: 'inline-flex',
          gap: '8px',
          padding: '4px',
          borderRadius: '10px',
          backgroundColor: 'var(--color-roles-surface)',
          border: '1px solid var(--color-roles-outline-color)',
          alignSelf: 'flex-start',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'info'}
          className="sp-info-tab"
          onClick={() => handleSelectTab('info')}
          style={{
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor:
              activeTab === 'info' ? 'var(--color-roles-primary)' : 'transparent',
            color:
              activeTab === 'info'
                ? '#ffffff'
                : 'var(--color-roles-on-surface-variant)',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Approved Info ({initialItems.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'reports'}
          className="sp-info-tab"
          onClick={() => handleSelectTab('reports')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor:
              activeTab === 'reports' ? 'var(--color-roles-primary)' : 'transparent',
            color:
              activeTab === 'reports'
                ? '#ffffff'
                : 'var(--color-roles-on-surface-variant)',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <span>Answer Reports</span>
          <span
            style={{
              padding: '1px 7px',
              borderRadius: '999px',
              fontSize: '11px',
              fontWeight: 700,
              backgroundColor:
                activeTab === 'reports'
                  ? 'rgba(255, 255, 255, 0.22)'
                  : openReportsCount > 0
                    ? 'rgba(217, 119, 6, 0.14)'
                    : 'var(--color-roles-background)',
              color:
                activeTab === 'reports'
                  ? '#ffffff'
                  : openReportsCount > 0
                    ? '#b45309'
                    : 'var(--color-roles-on-surface-variant)',
            }}
          >
            {openReportsCount} open
          </span>
        </button>
      </div>

      {activeTab === 'info' ? (
        <ApprovedInfoManager initialItems={initialItems} />
      ) : (
        <AnswerReportsManager
          initialReports={initialReports}
          onNavigateToInfo={() => handleSelectTab('info')}
        />
      )}
    </div>
  );
}
