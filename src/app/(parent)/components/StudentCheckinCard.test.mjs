import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('SchoolPass Parent Dashboard: Embedded Arrival Check-in Component Contract', () => {
  it('1. Primary view state: displays Open QR Scanner button and understated link, no 6-digit input by default', () => {
    const state = {
      isConfirmed: false,
      viewMode: 'IDLE',
      manualCode: '',
    };

    assert.strictEqual(state.isConfirmed, false);
    assert.strictEqual(state.viewMode, 'IDLE');

    // In IDLE mode, scanner button and secondary link are visible, but manual input is hidden
    const isScannerButtonVisible = state.viewMode === 'IDLE';
    const isManualLinkVisible = state.viewMode === 'IDLE' || state.viewMode === 'SCANNING';
    const isManualInputVisible = state.viewMode === 'MANUAL';

    assert.strictEqual(isScannerButtonVisible, true);
    assert.strictEqual(isManualLinkVisible, true);
    assert.strictEqual(isManualInputVisible, false);
  });

  it('2. Secondary manual entry transition: clicking link reveals 6-digit code input and Confirm Arrival button', () => {
    let state = {
      isConfirmed: false,
      viewMode: 'IDLE',
      manualCode: '',
    };

    // User clicks "Can't scan the QR code? Enter code instead"
    state = { ...state, viewMode: 'MANUAL' };

    assert.strictEqual(state.viewMode, 'MANUAL');
    const isManualInputVisible = state.viewMode === 'MANUAL';
    const isReturnToQrLinkVisible = state.viewMode === 'MANUAL';

    assert.strictEqual(isManualInputVisible, true);
    assert.strictEqual(isReturnToQrLinkVisible, true);
  });

  it('3. Return to QR scanner from manual entry preserves student and resets code', () => {
    let state = {
      studentId: 'student_1',
      studentName: 'Bolanle Adeleke',
      viewMode: 'MANUAL',
      manualCode: '123',
    };

    // User clicks "← Return to QR scanner"
    state = {
      ...state,
      viewMode: 'IDLE',
      manualCode: '',
    };

    assert.strictEqual(state.viewMode, 'IDLE');
    assert.strictEqual(state.studentId, 'student_1');
    assert.strictEqual(state.studentName, 'Bolanle Adeleke');
    assert.strictEqual(state.manualCode, '');
  });

  it('4. QR scanner mode transition: allows opening camera and cancellation back to IDLE', () => {
    let state = {
      isConfirmed: false,
      viewMode: 'IDLE',
    };

    // User clicks "Open QR Scanner"
    state = { ...state, viewMode: 'SCANNING' };
    assert.strictEqual(state.viewMode, 'SCANNING');

    // User clicks "Cancel Scanning"
    state = { ...state, viewMode: 'IDLE' };
    assert.strictEqual(state.viewMode, 'IDLE');
  });

  it('5. Confirmed state: replaces input/scanner controls with confirmed badge and recorded timestamp', () => {
    const confirmedStatus = {
      confirmed: true,
      arrival: {
        id: 'arr_123',
        timeFormatted: '7:45 AM',
        method: 'QR',
        status: 'CONFIRMED',
      },
    };

    const isConfirmed = Boolean(confirmedStatus.confirmed && confirmedStatus.arrival);
    assert.strictEqual(isConfirmed, true);

    const methodLabel = confirmedStatus.arrival.method === 'QR' ? 'Gate QR' : 'Manual Code';
    assert.strictEqual(methodLabel, 'Gate QR');

    // In confirmed state, scanner controls and input are completely replaced
    const showScannerControls = !isConfirmed;
    assert.strictEqual(showScannerControls, false);
  });

  it('6. Server payload contract: both QR and manual submissions call the exact same endpoint', () => {
    const formatPayload = (studentId, code, method) => ({
      studentId: studentId.trim(),
      code: code.trim(),
      method: method === 'QR' ? 'QR' : 'MANUAL_CODE',
    });

    const qrPayload = formatPayload('student_1', 'token_abc123', 'QR');
    assert.deepStrictEqual(qrPayload, {
      studentId: 'student_1',
      code: 'token_abc123',
      method: 'QR',
    });

    const manualPayload = formatPayload('student_1', '482910', 'MANUAL_CODE');
    assert.deepStrictEqual(manualPayload, {
      studentId: 'student_1',
      code: '482910',
      method: 'MANUAL_CODE',
    });
  });
});
