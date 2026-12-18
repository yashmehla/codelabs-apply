import React, { useState, useEffect, useRef, useMemo } from 'react';
import jsQR from 'jsqr';
import { formatIstDateTime } from '../utils/istTime';

export default function AttendanceScannerPanel({
  submissions,
  authToken,
  onAttendanceUpdated,
  onOpenCandidate,
  showToast
}) {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualId, setManualId] = useState('');
  const [rosterFilter, setRosterFilter] = useState('all'); // all | present | absent
  const [rosterSearch, setRosterSearch] = useState('');
  const [busyId, setBusyId] = useState('');
  const [lastScanResult, setLastScanResult] = useState(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const lastDecodedRef = useRef({ code: '', at: 0 });
  const submittingRef = useRef(false);

  const interviewRoster = useMemo(() => {
    return submissions.filter((s) =>
      ['shortlist_confirmed', 'selected', 'not_selected'].includes(s.status)
    );
  }, [submissions]);

  const presentCount = useMemo(
    () => interviewRoster.filter((s) => s.attendance?.present).length,
    [interviewRoster]
  );

  const filteredRoster = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return interviewRoster.filter((s) => {
      const isPresent = Boolean(s.attendance?.present);
      if (rosterFilter === 'present' && !isPresent) return false;
      if (rosterFilter === 'absent' && isPresent) return false;
      if (!q) return true;
      return (
        s.id.toLowerCase().includes(q) ||
        (s.summary?.name || '').toLowerCase().includes(q) ||
        (s.summary?.rollNo || '').toLowerCase().includes(q) ||
        (s.summary?.domain || '').toLowerCase().includes(q) ||
        (s.summary?.email || '').toLowerCase().includes(q)
      );
    });
  }, [interviewRoster, rosterFilter, rosterSearch]);

  const submitAttendance = async (rawCode, present = true, source = 'scan') => {
    const submissionId = String(rawCode || '').trim();
    if (!submissionId || submittingRef.current) return;

    submittingRef.current = true;
    setBusyId(submissionId);
    try {
      const res = await fetch('/api/manage/attendance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-management-key': authToken
        },
        body: JSON.stringify({ submissionId, present })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        const errMsg = data.message || `Failed to mark attendance (${res.status}).`;
        setLastScanResult({
          ok: false,
          code: submissionId,
          message: errMsg,
          candidate: data.candidate || null
        });
        showToast('error', errMsg);
        return;
      }

      if (onAttendanceUpdated && data.record) {
        onAttendanceUpdated(data.record);
      }

      const name = data.candidate?.summary?.name || submissionId;
      const statusMsg = !present
        ? `Unmarked attendance for ${name}`
        : data.alreadyMarked
          ? `${name} is already marked Present`
          : `Marked ${name} as Present`;

      setLastScanResult({
        ok: true,
        alreadyMarked: Boolean(data.alreadyMarked),
        present: Boolean(present),
        code: data.candidate?.id || submissionId,
        message: statusMsg,
        candidate: data.candidate
      });
      showToast('success', statusMsg);
      if (source === 'manual') {
        setManualId('');
      }
    } catch (err) {
      const msg = err.message || 'Network error while marking attendance.';
      setLastScanResult({ ok: false, code: submissionId, message: msg });
      showToast('error', msg);
    } finally {
      submittingRef.current = false;
      setBusyId('');
    }
  };

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Use manual Application ID entry below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      streamRef.current = stream;
      setCameraActive(true);

      // Attach stream after state renders video element
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch (err) {
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Allow camera access or enter the Application ID manually.'
          : err.message || 'Could not start camera.'
      );
      stopCamera();
    }
  };

  useEffect(() => {
    if (!cameraActive) return undefined;

    let cancelled = false;
    let lastTick = 0;
    const detector =
      typeof window !== 'undefined' && 'BarcodeDetector' in window
        ? new window.BarcodeDetector({ formats: ['qr_code'] })
        : null;

    const scanLoop = async (ts) => {
      if (cancelled) return;
      if (ts - lastTick >= 140) {
        lastTick = ts;
        const video = videoRef.current;
        if (video && video.readyState >= 2 && video.videoWidth > 0) {
          let decoded = '';
          if (detector) {
            try {
              const codes = await detector.detect(video);
              if (codes && codes.length > 0 && codes[0].rawValue) {
                decoded = codes[0].rawValue.trim();
              }
            } catch {
              // Fallback to canvas jsQR below
            }
          }

          if (!decoded) {
            const canvas = canvasRef.current;
            if (canvas) {
              const w = video.videoWidth;
              const h = video.videoHeight;
              if (canvas.width !== w) canvas.width = w;
              if (canvas.height !== h) canvas.height = h;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(video, 0, 0, w, h);
                const imgData = ctx.getImageData(0, 0, w, h);
                const qr = jsQR(imgData.data, w, h, { inversionAttempts: 'dontInvert' });
                if (qr && qr.data) {
                  decoded = qr.data.trim();
                }
              }
            }
          }

          if (decoded) {
            const now = Date.now();
            if (
              decoded !== lastDecodedRef.current.code ||
              now - lastDecodedRef.current.at > 3000
            ) {
              lastDecodedRef.current = { code: decoded, at: now };
              submitAttendance(decoded, true, 'scan');
            }
          }
        }
      }
      if (!cancelled) {
        rafRef.current = requestAnimationFrame(scanLoop);
      }
    };

    rafRef.current = requestAnimationFrame(scanLoop);
    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [cameraActive]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualId.trim()) return;
    submitAttendance(manualId.trim(), true, 'manual');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      {/* Top Scanner & Manual Check-In Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1rem' }}>
        {/* Camera QR Scanner Card */}
        <div style={{ background: '#121214', border: '1px solid #27272a', borderRadius: '10px', padding: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', gap: '0.5rem' }}>
            <div>
              <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                QR Check-In Scanner
              </div>
              <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#fafafa' }}>
                Scan Candidate Pass
              </div>
            </div>
            {cameraActive ? (
              <button type="button" onClick={stopCamera} className="manage-act-btn is-not-select is-current">
                Stop Camera
              </button>
            ) : (
              <button type="button" onClick={startCamera} className="manage-act-btn is-approve-white is-lg">
                Start Camera
              </button>
            )}
          </div>

          <div
            style={{
              position: 'relative',
              width: '100%',
              minHeight: '220px',
              background: '#09090b',
              border: '1px solid #27272a',
              borderRadius: '8px',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {cameraActive ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  style={{ width: '100%', maxHeight: '280px', objectFit: 'cover', display: 'block' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: '18%',
                    border: '2px solid rgba(56, 189, 248, 0.85)',
                    borderRadius: '10px',
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.35)',
                    pointerEvents: 'none'
                  }}
                />
              </>
            ) : (
              <div style={{ padding: '1.25rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                Click <strong>Start Camera</strong> and point at the candidate&rsquo;s Interview QR Code to mark them present automatically.
              </div>
            )}
          </div>
          <canvas ref={canvasRef} style={{ display: 'none' }} />

          {cameraError && (
            <div className="manage-alert-error" style={{ marginTop: '0.65rem' }}>
              {cameraError}
            </div>
          )}
        </div>

        {/* Manual Entry + Latest Scan Result Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ background: '#121214', border: '1px solid #27272a', borderRadius: '10px', padding: '1rem' }}>
            <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.35rem' }}>
              Manual Check-In (Fallback)
            </div>
            <form onSubmit={handleManualSubmit} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                value={manualId}
                onChange={(e) => setManualId(e.target.value)}
                placeholder="Enter Application ID..."
                className="manage-input"
                style={{ flex: 1, minWidth: '170px', fontFamily: 'var(--font-mono)' }}
              />
              <button
                type="submit"
                disabled={!manualId.trim() || Boolean(busyId)}
                className="manage-btn-primary"
              >
                {busyId ? 'Marking...' : 'Mark Present'}
              </button>
            </form>
          </div>

          {/* Last Scanned Result */}
          <div
            style={{
              flex: 1,
              background: lastScanResult
                ? lastScanResult.ok
                  ? 'rgba(52, 211, 153, 0.08)'
                  : 'rgba(244, 63, 94, 0.08)'
                : '#121214',
              border: `1px solid ${
                lastScanResult
                  ? lastScanResult.ok
                    ? 'rgba(52, 211, 153, 0.35)'
                    : 'rgba(244, 63, 94, 0.35)'
                  : '#27272a'
              }`,
              borderRadius: '10px',
              padding: '1rem'
            }}
          >
            <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>
              Latest Scan / Check-In
            </div>
            {!lastScanResult ? (
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                No candidate scanned yet in this session.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div style={{ fontSize: '0.96rem', fontWeight: 700, color: lastScanResult.ok ? '#34d399' : '#fda4af' }}>
                  {lastScanResult.message}
                </div>
                {lastScanResult.candidate && (
                  <div style={{ fontSize: '0.82rem', color: '#e4e4e7', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                    <div>
                      <strong>Name:</strong> {lastScanResult.candidate.summary?.name || '—'}
                    </div>
                    <div>
                      <strong>ID:</strong> <span style={{ fontFamily: 'var(--font-mono)' }}>{lastScanResult.candidate.id}</span>
                      {lastScanResult.candidate.summary?.rollNo ? ` • Roll: ${lastScanResult.candidate.summary.rollNo}` : ''}
                    </div>
                    {lastScanResult.candidate.summary?.domain && (
                      <div>
                        <strong>Domain:</strong> {lastScanResult.candidate.summary.domain}
                      </div>
                    )}
                    {lastScanResult.candidate.attendance?.markedAt && (
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        Checked in at {formatIstDateTime(lastScanResult.candidate.attendance.markedAt)}
                        {lastScanResult.candidate.attendance.markedBy ? ` by ${lastScanResult.candidate.attendance.markedBy}` : ''}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interview Attendance Roster */}
      <div style={{ background: '#121214', border: '1px solid #27272a', borderRadius: '10px', padding: '1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
          <div>
            <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Interview Attendance Roster
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#fafafa' }}>
              Present: <span style={{ color: '#34d399' }}>{presentCount}</span> / {interviewRoster.length}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
            {[
              { key: 'all', label: `All (${interviewRoster.length})` },
              { key: 'present', label: `Present (${presentCount})` },
              { key: 'absent', label: `Not Checked In (${interviewRoster.length - presentCount})` }
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setRosterFilter(f.key)}
                className={`manage-tab-btn ${rosterFilter === f.key ? 'is-active' : ''}`}
              >
                {f.label}
              </button>
            ))}
            <input
              type="search"
              value={rosterSearch}
              onChange={(e) => setRosterSearch(e.target.value)}
              placeholder="Filter roster..."
              className="manage-input"
              style={{ minWidth: '170px' }}
            />
          </div>
        </div>

        {filteredRoster.length === 0 ? (
          <div className="manage-empty-state">No interview candidates match this filter.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {filteredRoster.map((sub) => {
              const isPresent = Boolean(sub.attendance?.present);
              const busy = busyId === sub.id;
              return (
                <div
                  key={sub.id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.6rem',
                    padding: '0.65rem 0.8rem',
                    background: '#18181b',
                    border: `1px solid ${isPresent ? 'rgba(52, 211, 153, 0.35)' : '#27272a'}`,
                    borderRadius: '8px'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => onOpenCandidate(sub)}
                        className="manage-candidate-btn"
                      >
                        {sub.summary?.name || 'Unnamed'}
                      </button>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: '#a1a1aa' }}>
                        {sub.id}
                      </span>
                      {isPresent && (
                        <span
                          className="manage-status-badge"
                          style={{
                            color: '#34d399',
                            background: 'rgba(52, 211, 153, 0.14)',
                            borderColor: 'rgba(52, 211, 153, 0.38)'
                          }}
                        >
                          Present
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.18rem' }}>
                      {sub.summary?.domain || '—'}
                      {sub.summary?.rollNo ? ` • Roll: ${sub.summary.rollNo}` : ''}
                      {isPresent && sub.attendance?.markedAt
                        ? ` • Checked in ${formatIstDateTime(sub.attendance.markedAt)}${sub.attendance.markedBy ? ` by ${sub.attendance.markedBy}` : ''}`
                        : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    {isPresent ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => submitAttendance(sub.id, false, 'roster')}
                        className="manage-act-btn"
                      >
                        {busy ? '...' : 'Unmark'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => submitAttendance(sub.id, true, 'roster')}
                        className="manage-act-btn is-email-green is-lg"
                      >
                        {busy ? 'Marking...' : 'Mark Present'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
