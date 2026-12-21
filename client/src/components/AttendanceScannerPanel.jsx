import React, { useState, useEffect, useRef, useMemo } from 'react';
import jsQR from 'jsqr';
import { formatIstDateTime } from '../utils/istTime';

export default function AttendanceScannerPanel({
  submissions,
  authToken,
  formId,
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
    return submissions.filter((s) => s.status === 'shortlist_confirmed');
  }, [submissions]);

  const presentCount = useMemo(
    () => interviewRoster.filter((s) => s.attendance?.present).length,
    [interviewRoster]
  );

  const filteredRoster = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    const list = interviewRoster.filter((s) => {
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
    return [...list].sort((a, b) => {
      const ap = Boolean(a.attendance?.present);
      const bp = Boolean(b.attendance?.present);
      if (ap !== bp) return ap ? -1 : 1;
      const ta = typeof a.attendance?.tokenNumber === 'number' ? a.attendance.tokenNumber : Number.MAX_SAFE_INTEGER;
      const tb = typeof b.attendance?.tokenNumber === 'number' ? b.attendance.tokenNumber : Number.MAX_SAFE_INTEGER;
      return ta - tb;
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
        body: JSON.stringify({ submissionId, present, ...(formId ? { formId } : {}) })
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
      const tokenNum = data.tokenNumber ?? data.candidate?.attendance?.tokenNumber;
      const tokenTag = tokenNum ? ` (Token #${tokenNum})` : '';
      const statusMsg = !present
        ? `Unmarked attendance for ${name}`
        : data.alreadyMarked
          ? `${name} is already marked Present${tokenTag}`
          : `Marked ${name} as Present${tokenTag}`;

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
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play().catch(() => {});
      }
      setCameraActive(true);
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
                const qr = jsQR(imgData.data, w, h, { inversionAttempts: 'attemptBoth' });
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

  const totalCount = interviewRoster.length;
  const pendingCount = Math.max(0, totalCount - presentCount);
  const progressPct = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
      {/* Live Check-In Progress Strip */}
      <div
        style={{
          background: '#121214',
          border: '1px solid #27272a',
          borderRadius: '10px',
          padding: '0.85rem 1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem'
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <span style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Interview Check-In
            </span>
            <span style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: '#71717a' }}>
              &bull; {progressPct}% arrived
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', fontSize: '0.74rem', fontFamily: 'var(--font-mono)' }}>
            <span style={{ background: 'rgba(52, 211, 153, 0.12)', color: '#34d399', border: '1px solid rgba(52, 211, 153, 0.28)', padding: '0.16rem 0.55rem', borderRadius: '9999px' }}>
              Present: {presentCount}
            </span>
            <span style={{ background: 'rgba(250, 204, 21, 0.1)', color: '#facc15', border: '1px solid rgba(250, 204, 21, 0.25)', padding: '0.16rem 0.55rem', borderRadius: '9999px' }}>
              Pending: {pendingCount}
            </span>
            <span style={{ background: '#18181b', color: '#a1a1aa', border: '1px solid #27272a', padding: '0.16rem 0.55rem', borderRadius: '9999px' }}>
              Total: {totalCount}
            </span>
          </div>
        </div>
        <div style={{ height: '6px', background: '#1e1e22', borderRadius: '9999px', overflow: 'hidden' }}>
          <div
            style={{
              width: `${progressPct}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #38bdf8, #34d399)',
              borderRadius: '9999px',
              transition: 'width 0.3s ease'
            }}
          />
        </div>
      </div>

      {/* Top Scanner & Manual Check-In Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.9rem' }}>
        {/* Camera QR Scanner Card */}
        <div style={{ background: '#121214', border: '1px solid #27272a', borderRadius: '10px', padding: '0.95rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: cameraActive ? '#34d399' : '#52525b',
                  boxShadow: cameraActive ? '0 0 8px #34d399' : 'none'
                }}
              />
              <div>
                <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#fafafa', lineHeight: 1.2 }}>
                  QR Camera Scanner
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {cameraActive ? 'Live • Point at candidate QR pass' : 'Ready to scan passes'}
                </div>
              </div>
            </div>
            {cameraActive ? (
              <button type="button" onClick={stopCamera} className="manage-act-btn is-not-select is-current is-lg">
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
              height: '260px',
              background: '#09090b',
              border: `1px solid ${cameraActive ? 'rgba(56, 189, 248, 0.45)' : '#27272a'}`,
              borderRadius: '10px',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: cameraActive ? 'block' : 'none'
              }}
            />
            {cameraActive ? (
              <div style={{ position: 'absolute', inset: '18%', pointerEvents: 'none' }}>
                <span style={{ position: 'absolute', top: 0, left: 0, width: '22px', height: '22px', borderTop: '3px solid #38bdf8', borderLeft: '3px solid #38bdf8', borderTopLeftRadius: '6px' }} />
                <span style={{ position: 'absolute', top: 0, right: 0, width: '22px', height: '22px', borderTop: '3px solid #38bdf8', borderRight: '3px solid #38bdf8', borderTopRightRadius: '6px' }} />
                <span style={{ position: 'absolute', bottom: 0, left: 0, width: '22px', height: '22px', borderBottom: '3px solid #38bdf8', borderLeft: '3px solid #38bdf8', borderBottomLeftRadius: '6px' }} />
                <span style={{ position: 'absolute', bottom: 0, right: 0, width: '22px', height: '22px', borderBottom: '3px solid #38bdf8', borderRight: '3px solid #38bdf8', borderBottomRightRadius: '6px' }} />
              </div>
            ) : (
              <div style={{ padding: '1.5rem 1.1rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#18181b', border: '1px solid #27272a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38bdf8', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: 700 }}>
                  QR
                </div>
                <div style={{ color: '#d4d4d8', fontSize: '0.84rem', fontWeight: 500 }}>
                  Camera is paused
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.76rem', maxWidth: '260px', lineHeight: 1.45 }}>
                  Tap <strong>Start Camera</strong> and point at the candidate&rsquo;s Interview QR Pass to mark them present automatically.
                </div>
              </div>
            )}
          </div>
          <canvas ref={canvasRef} style={{ display: 'none' }} />

          {cameraError && (
            <div className="manage-alert-error">
              {cameraError}
            </div>
          )}
        </div>

        {/* Manual Entry + Latest Scan Result Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ background: '#121214', border: '1px solid #27272a', borderRadius: '10px', padding: '0.95rem' }}>
            <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.45rem' }}>
              Manual Check-In by Application ID
            </div>
            <form onSubmit={handleManualSubmit} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                value={manualId}
                onChange={(e) => setManualId(e.target.value)}
                placeholder="Paste or type Application ID..."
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
              padding: '0.95rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '0.6rem'
            }}
          >
            <div>
              <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.4rem' }}>
                Latest Check-In Result
              </div>
              {!lastScanResult ? (
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Scan a QR code or enter an Application ID to view candidate details and mark attendance.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <div style={{ fontSize: '0.96rem', fontWeight: 700, color: lastScanResult.ok ? '#34d399' : '#fda4af' }}>
                    {lastScanResult.ok ? '✓ ' : '✕ '}
                    {lastScanResult.message}
                  </div>
                  {lastScanResult.candidate && (
                    <div style={{ fontSize: '0.82rem', color: '#e4e4e7', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                        <strong>{lastScanResult.candidate.summary?.name || '—'}</strong>
                        {lastScanResult.candidate.summary?.domain && (
                          <span style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', background: '#18181b', border: '1px solid #27272a', padding: '0.1rem 0.45rem', borderRadius: '4px', color: '#a1a1aa' }}>
                            {lastScanResult.candidate.summary.domain}
                          </span>
                        )}
                      </div>
                      <div style={{ color: '#a1a1aa', fontSize: '0.78rem' }}>
                        ID: <span style={{ fontFamily: 'var(--font-mono)', color: '#e4e4e7' }}>{lastScanResult.candidate.id}</span>
                        {lastScanResult.candidate.summary?.rollNo ? ` • Roll: ${lastScanResult.candidate.summary.rollNo}` : ''}
                      </div>
                      {lastScanResult.candidate.attendance?.markedAt && (
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          Checked in {formatIstDateTime(lastScanResult.candidate.attendance.markedAt)}
                          {lastScanResult.candidate.attendance.markedBy ? ` by ${lastScanResult.candidate.attendance.markedBy}` : ''}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            {lastScanResult?.candidate && (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    const matched = submissions.find((s) => s.id === lastScanResult.candidate.id);
                    if (matched) onOpenCandidate(matched);
                  }}
                  className="manage-act-btn is-lg"
                >
                  Open Candidate Profile
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interview Attendance Roster */}
      <div style={{ background: '#121214', border: '1px solid #27272a', borderRadius: '10px', padding: '0.95rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
          <div>
            <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Shortlisted Candidates Roster
            </div>
            <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#fafafa' }}>
              <span style={{ color: '#34d399' }}>{presentCount}</span> checked in out of {totalCount}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center', flex: '1 1 280px', justifyContent: 'flex-end' }}>
            {[
              { key: 'all', label: `All (${totalCount})` },
              { key: 'present', label: `Present (${presentCount})` },
              { key: 'absent', label: `Pending (${pendingCount})` }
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
                          {sub.attendance?.tokenNumber ? `Token #${sub.attendance.tokenNumber}` : 'Present'}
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
