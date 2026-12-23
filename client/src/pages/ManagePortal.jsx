import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import ReactDOM from 'react-dom';
import AttendanceScannerPanel from '../components/AttendanceScannerPanel';
import { DEFAULT_COHORT_CONFIG, getIntakeState, slugifyCohort } from '../config/cohort';
import {
  parseIstDate,
  formatIstDateTime,
  formatIstShortDate,
  formatIstTime,
  toIstDatetimeInput,
  fromIstDatetimeInput
} from '../utils/istTime';

const STORAGE_KEY = 'codelabs_manage_token';

const STATUS_META = {
  pending: {
    label: 'Pending',
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.1)',
    border: 'rgba(148, 163, 184, 0.25)'
  },
  shortlisted: {
    label: 'Shortlisted',
    color: '#facc15',
    bg: 'rgba(250, 204, 21, 0.14)',
    border: 'rgba(250, 204, 21, 0.4)'
  },
  shortlist_confirmed: {
    label: 'Interview',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.15)',
    border: 'rgba(56, 189, 248, 0.4)'
  },
  selected: {
    label: 'Selected',
    color: '#34d399',
    bg: 'rgba(52, 211, 153, 0.14)',
    border: 'rgba(52, 211, 153, 0.38)'
  },
  not_shortlisted: {
    label: 'Not Shortlisted',
    color: '#fb923c',
    bg: 'rgba(251, 146, 60, 0.12)',
    border: 'rgba(251, 146, 60, 0.32)'
  },
  not_selected: {
    label: 'Rejected',
    color: '#f43f5e',
    bg: 'rgba(244, 63, 94, 0.12)',
    border: 'rgba(244, 63, 94, 0.34)'
  }
};

const ROLE_LABELS = {
  superadmin: 'Superadmin',
  admin: 'Admin (Approver)',
  hiring_team: 'Hiring Team'
};

const EMAIL_TYPE_META = {
  shortlisted: { label: 'Under Review Email', color: '#facc15' },
  shortlist_confirmed: { label: 'Shortlisted Email', color: '#4ade80' },
  interview_invite: { label: 'Interview Details', color: '#38bdf8' },
  interview_qr_pass: { label: 'QR Check-In Pass', color: '#38bdf8' },
  whatsapp_invite: { label: 'WhatsApp Group', color: '#22c55e' },
  selected: { label: 'Selected Email', color: '#34d399' },
  not_shortlisted: { label: 'Not Shortlisted Email', color: '#f87171' },
  not_selected: { label: 'Rejection Email', color: '#f43f5e' }
};

function formatDateTime(iso) {
  return formatIstDateTime(iso, '—');
}

function formatShortDate(iso) {
  return formatIstShortDate(iso, '—');
}

function isUrl(value) {
  return typeof value === 'string' && /^https?:\/\/\S+$/i.test(value.trim());
}

function toLocalDatetimeInput(iso) {
  return toIstDatetimeInput(iso);
}

async function parseJsonSafe(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Server returned ${res.status} ${res.statusText || 'Error'}: ${text.slice(0, 140)}`);
  }
}

const LEGACY_FALL_2026_FORM_ID = 'fall-2k26-phase2';

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const clean = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && clean[i + 1] === '\n') i += 1;
      row.push(cell.trim());
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((v) => v !== '')) rows.push(row);
  }
  return rows;
}

export default function ManagePortal({ cohortConfig = DEFAULT_COHORT_CONFIG, onConfigUpdated, legacyMode = false }) {
  const [authToken, setAuthToken] = useState(() => sessionStorage.getItem(STORAGE_KEY) || '');
  const [currentUser, setCurrentUser] = useState(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isAuthed, setIsAuthed] = useState(false);

  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState(null);
  const [storageMode, setStorageMode] = useState('');
  const [formId, setFormId] = useState('');
  const [importingCsv, setImportingCsv] = useState(false);
  const legacyCsvInputRef = useRef(null);

  // Superadmin Cohort Settings Modal
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cfgName, setCfgName] = useState(cohortConfig.cohortName || 'Winter 2K27');
  const [cfgFormId, setCfgFormId] = useState(cohortConfig.tallyFormId || 'e5aP7o');
  const [cfgOpen, setCfgOpen] = useState(cohortConfig.intakesOpen !== false);
  const [cfgStartAt, setCfgStartAt] = useState(toLocalDatetimeInput(cohortConfig.intakeStartAt));
  const [cfgEndAt, setCfgEndAt] = useState(toLocalDatetimeInput(cohortConfig.intakeEndAt));
  const [cfgUnlockAt, setCfgUnlockAt] = useState(toLocalDatetimeInput(cohortConfig.selectionUnlockAt));
  const [savingCfg, setSavingCfg] = useState(false);
  const [dbInfo, setDbInfo] = useState(null);
  const [resettingDb, setResettingDb] = useState(false);

  // Superadmin Team & Permissions Modal
  const [teamOpen, setTeamOpen] = useState(false);
  const [staffList, setStaffList] = useState([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [newUserId, setNewUserId] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('hiring_team');
  const [newScopeType, setNewScopeType] = useState('all');
  const [newAllowedDomains, setNewAllowedDomains] = useState('');
  const [savingStaff, setSavingStaff] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);

  const [showAnalytics, setShowAnalytics] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [breakdownFilter, setBreakdownFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [toast, setToast] = useState(null);

  const [activeCandidate, setActiveCandidate] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteError, setNoteError] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  // Mandatory note prompt for quick table/bulk actions
  const [pendingDecision, setPendingDecision] = useState(null);
  const [decisionNoteInput, setDecisionNoteInput] = useState('');
  const [decisionNoteError, setDecisionNoteError] = useState('');
  const [decisionIncludeNote, setDecisionIncludeNote] = useState(false);

  // Email Dispatch & Interview Configuration Modal
  const [emailModal, setEmailModal] = useState(null);
  const [ivDate, setIvDate] = useState(cohortConfig.interviewDate || '');
  const [ivTime, setIvTime] = useState(cohortConfig.interviewTime || '');
  const [ivVenue, setIvVenue] = useState(cohortConfig.interviewVenue || '');
  const [ivCustomMsg, setIvCustomMsg] = useState(cohortConfig.interviewCustomMessage || '');
  const [ivSaveDefaults, setIvSaveDefaults] = useState(true);
  const [emailIncludeNote, setEmailIncludeNote] = useState(false);
  const [singleEmailInput, setSingleEmailInput] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [drawerIncludeNote, setDrawerIncludeNote] = useState(false);

  const searchInputRef = useRef(null);
  const noteInputRef = useRef(null);
  const hasSetDefaultTabRef = useRef(false);
  const onConfigUpdatedRef = useRef(onConfigUpdated);
  useEffect(() => {
    onConfigUpdatedRef.current = onConfigUpdated;
  }, [onConfigUpdated]);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const effectiveFormId = legacyMode ? LEGACY_FALL_2026_FORM_ID : '';

  const fetchData = useCallback(async (tokenToUse, { silent = false } = {}) => {
    if (!tokenToUse) return;
    if (!silent) setLoading(true);
    setFetchError('');
    try {
      const qs = effectiveFormId ? `?formId=${encodeURIComponent(effectiveFormId)}` : '';
      const res = await fetch(`/api/manage/submissions${qs}`, {
        headers: { 'x-management-key': tokenToUse }
      });
      if (res.status === 401) {
        sessionStorage.removeItem(STORAGE_KEY);
        hasSetDefaultTabRef.current = false;
        setAuthToken('');
        setCurrentUser(null);
        setIsAuthed(false);
        setAuthError('Session expired or invalid credentials.');
        return;
      }
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to load submissions from Tally.');
      }
      setSubmissions(data.submissions || []);
      setStats(data.stats || null);
      setStorageMode(data.storageMode || '');
      setFormId(data.formId || '');
      if (data.user) {
        setCurrentUser(data.user);
        if (!hasSetDefaultTabRef.current) {
          hasSetDefaultTabRef.current = true;
          if (legacyMode) setStatusFilter('shortlist_confirmed');
          else if (data.user.role === 'hiring_team') setStatusFilter('pending');
          else setStatusFilter('admin_queue');
        }
      }
      if (data.cohortConfig && !legacyMode) {
        setCfgName(data.cohortConfig.cohortName || 'Winter 2K27');
        setCfgFormId(data.cohortConfig.tallyFormId || 'e5aP7o');
        setCfgOpen(data.cohortConfig.intakesOpen !== false);
        setCfgStartAt(toLocalDatetimeInput(data.cohortConfig.intakeStartAt));
        setCfgEndAt(toLocalDatetimeInput(data.cohortConfig.intakeEndAt));
        setCfgUnlockAt(toLocalDatetimeInput(data.cohortConfig.selectionUnlockAt));
        if (onConfigUpdatedRef.current) onConfigUpdatedRef.current(data.cohortConfig);
      }
      setIsAuthed(true);
      setLastSyncedAt(new Date());
      if (!silent) setSelectedIds(new Set());
    } catch (err) {
      setFetchError(err.message || 'Unable to connect to management API.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [effectiveFormId, legacyMode]);

  useEffect(() => {
    if (authToken) {
      fetchData(authToken);
    }
  }, [authToken, fetchData]);

  // Fast 5-second MongoDB-only sync for near real-time multi-panel updates
  const syncReviewsOnly = useCallback(async () => {
    if (!authToken || !isAuthed || document.visibilityState !== 'visible') return;
    try {
      const qs = effectiveFormId ? `?formId=${encodeURIComponent(effectiveFormId)}` : '';
      const res = await fetch(`/api/manage/reviews-sync${qs}`, {
        headers: { 'x-management-key': authToken }
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.success || !data.statuses) return;

      const statusMap = data.statuses;
      setSubmissions((prev) => {
        if (prev.length === 0) return prev;
        let changed = false;
        const next = prev.map((sub) => {
          const saved = statusMap[sub.id];
          const nextStatus = saved?.status || 'pending';
          const nextNote = saved?.note || '';
          const nextBy = saved?.reviewedBy || '';
          const nextUpdated = saved?.updatedAt || null;
          const nextEmailLogs = Array.isArray(saved?.emailLogs) ? saved.emailLogs : [];
          const nextAtt = saved?.attendance || { present: false, tokenNumber: null, markedAt: null, markedBy: '' };
          if (
            sub.status !== nextStatus ||
            sub.note !== nextNote ||
            sub.reviewedBy !== nextBy ||
            sub.updatedAt !== nextUpdated ||
            (sub.emailLogs?.length || 0) !== nextEmailLogs.length ||
            Boolean(sub.attendance?.present) !== Boolean(nextAtt.present) ||
            (sub.attendance?.tokenNumber ?? null) !== (nextAtt.tokenNumber ?? null) ||
            (sub.attendance?.markedAt || null) !== (nextAtt.markedAt || null)
          ) {
            changed = true;
            return {
              ...sub,
              status: nextStatus,
              note: nextNote,
              reviewedBy: nextBy,
              history: Array.isArray(saved?.history) ? saved.history : sub.history || [],
              emailLogs: nextEmailLogs,
              attendance: nextAtt,
              updatedAt: nextUpdated
            };
          }
          return sub;
        });

        if (!changed) return prev;

        setStats((prevStats) =>
          prevStats ? { ...prevStats, byStatus: recomputeStatusCounts(next) } : prevStats
        );
        setActiveCandidate((prevActive) => {
          if (!prevActive) return null;
          const updated = next.find((n) => n.id === prevActive.id);
          return updated || prevActive;
        });
        return next;
      });

      if (data.storageMode) setStorageMode(data.storageMode);
      if (data.cohortConfig && onConfigUpdatedRef.current) {
        onConfigUpdatedRef.current(data.cohortConfig);
      }
      setLastSyncedAt(new Date());
    } catch {
      // Silent background sync error; next tick will retry
    }
  }, [authToken, isAuthed]);

  useEffect(() => {
    if (!authToken || !isAuthed) return undefined;
    const fastId = setInterval(syncReviewsOnly, 5000);
    return () => clearInterval(fastId);
  }, [authToken, isAuthed, syncReviewsOnly]);

  // Full Tally submissions refresh every 2 minutes
  useEffect(() => {
    if (!authToken || !isAuthed) return undefined;
    const intervalId = setInterval(() => {
      fetchData(authToken, { silent: true });
    }, 120000);
    return () => clearInterval(intervalId);
  }, [authToken, isAuthed, fetchData]);

  // Global "/" shortcut to focus search when authed and no modal is open
  useEffect(() => {
    if (!isAuthed || activeCandidate || settingsOpen || teamOpen || emailModal || pendingDecision) return undefined;
    const onKey = (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isAuthed, activeCandidate, settingsOpen, teamOpen, emailModal, pendingDecision]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const cleanUser = usernameInput.trim().toLowerCase();
    const cleanPass = passwordInput.trim();
    if (!cleanUser || !cleanPass) {
      setAuthError('Please enter both username/staff ID and password.');
      return;
    }

    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/manage/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUser, password: cleanPass })
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        setAuthError(data.message || 'Invalid credentials.');
        return;
      }
      sessionStorage.setItem(STORAGE_KEY, data.token);
      if (data.user) {
        hasSetDefaultTabRef.current = true;
        setStatusFilter(data.user.role === 'hiring_team' ? 'pending' : 'admin_queue');
      }
      setCurrentUser(data.user || null);
      setIsAuthed(true);
      setAuthToken(data.token);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err.message || 'Unable to reach authentication server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    hasSetDefaultTabRef.current = false;
    setAuthToken('');
    setCurrentUser(null);
    setIsAuthed(false);
    setSubmissions([]);
    setStats(null);
    setActiveCandidate(null);
    setSelectedIds(new Set());
    setTeamOpen(false);
    setSettingsOpen(false);
  };

  const role = currentUser?.role || 'hiring_team';
  const isSuperadmin = role === 'superadmin';
  const canApproveFinal = role === 'superadmin' || role === 'admin';

  const recomputeStatusCounts = (list) => {
    const byStatus = {
      pending: 0,
      shortlisted: 0,
      not_shortlisted: 0,
      shortlist_confirmed: 0,
      selected: 0,
      not_selected: 0
    };
    for (const item of list) {
      byStatus[item.status] = (byStatus[item.status] || 0) + 1;
    }
    return byStatus;
  };

  const isNoteMandatory = useCallback(
    (targetStatus) => {
      if (targetStatus === 'pending') return false;
      if (role === 'hiring_team') return true;
      return ['selected', 'not_selected'].includes(targetStatus);
    },
    [role]
  );

  const handleStatusChange = async (submissionId, newStatus, optionalNote, includeNoteInEmail = false) => {
    const noteText = optionalNote !== undefined ? optionalNote : noteDraft;
    if (isNoteMandatory(newStatus) && (!noteText || !String(noteText).trim())) {
      setNoteError('A reviewer note is mandatory for this decision.');
      noteInputRef.current?.focus();
      showToast('error', 'Please enter a mandatory note first.');
      return false;
    }

    const targetSub = submissions.find((s) => s.id === submissionId);
    setNoteError('');
    setUpdatingId(submissionId);
    try {
      const payload = {
        submissionId,
        status: newStatus,
        note: String(noteText || '').trim(),
        includeNoteInEmail: Boolean(includeNoteInEmail),
        candidate: targetSub
          ? {
              name: targetSub.summary?.name || '',
              email: targetSub.summary?.email || '',
              domain: targetSub.summary?.domain || ''
            }
          : undefined,
        ...(effectiveFormId ? { formId: effectiveFormId } : {})
      };

      const res = await fetch('/api/manage/status', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-management-key': authToken
        },
        body: JSON.stringify(payload)
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to update status.');
      }

      const updatedRecord = data.record;
      setSubmissions((prev) => {
        const next = prev.map((s) =>
          s.id === submissionId
            ? {
                ...s,
                status: updatedRecord.status,
                note: updatedRecord.note,
                reviewedBy: updatedRecord.reviewedBy,
                history: updatedRecord.history || s.history || [],
                emailLogs: updatedRecord.emailLogs || s.emailLogs || [],
                updatedAt: updatedRecord.updatedAt
              }
            : s
        );
        setStats((prevStats) =>
          prevStats ? { ...prevStats, byStatus: recomputeStatusCounts(next) } : prevStats
        );
        return next;
      });

      if (activeCandidate && activeCandidate.id === submissionId) {
        setActiveCandidate((prev) =>
          prev
            ? {
                ...prev,
                status: updatedRecord.status,
                note: updatedRecord.note,
                reviewedBy: updatedRecord.reviewedBy,
                history: updatedRecord.history || prev.history || [],
                emailLogs: updatedRecord.emailLogs || prev.emailLogs || [],
                updatedAt: updatedRecord.updatedAt
              }
            : null
        );
        setNoteDraft('');
        setNoteError('');
        setDrawerIncludeNote(false);
      }

      const label = STATUS_META[newStatus]?.label || newStatus;
      if (data.emailResult?.sent) {
        showToast('success', `Marked as ${label} & email sent to ${data.emailResult.to}`);
      } else if (data.emailResult && data.emailResult.sent === false) {
        showToast('error', `Marked as ${label}, but email failed: ${data.emailResult.error}`);
      } else {
        showToast('success', `Marked as ${label}`);
      }
      return true;
    } catch (err) {
      showToast('error', err.message || 'Status update failed.');
      return false;
    } finally {
      setUpdatingId(null);
    }
  };

  const handleBulkStatus = async (newStatus, bulkNote, includeNoteInEmail = false) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return false;
    if (isNoteMandatory(newStatus) && (!bulkNote || !String(bulkNote).trim())) {
      showToast('error', 'A reviewer note is mandatory for this bulk decision.');
      return false;
    }

    const subMap = new Map(submissions.map((s) => [s.id, s]));
    setBulkBusy(true);
    let updatedCount = 0;
    let autoEmailCount = 0;
    let autoEmailFailed = 0;
    try {
      const results = [];
      for (let i = 0; i < ids.length; i += 1) {
        const submissionId = ids[i];
        const targetSub = subMap.get(submissionId);
        const res = await fetch('/api/manage/status', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'x-management-key': authToken
          },
          body: JSON.stringify({
            submissionId,
            status: newStatus,
            note: String(bulkNote || '').trim(),
            includeNoteInEmail: Boolean(includeNoteInEmail),
            candidate: targetSub
              ? {
                  name: targetSub.summary?.name || '',
                  email: targetSub.summary?.email || '',
                  domain: targetSub.summary?.domain || ''
                }
              : undefined,
            ...(effectiveFormId ? { formId: effectiveFormId } : {})
          })
        });
        const data = await parseJsonSafe(res);
        if (res.ok && data.success) {
          updatedCount += 1;
          if (data.emailResult?.sent) autoEmailCount += 1;
          else if (data.emailResult && data.emailResult.sent === false) autoEmailFailed += 1;
          results.push(data.record);
        }
        // Small throttle when Resend automated email is triggered in bulk
        if (['shortlisted', 'shortlist_confirmed'].includes(newStatus) && i < ids.length - 1) {
          await new Promise((r) => setTimeout(r, 550));
        }
      }

      const map = new Map(results.filter(Boolean).map((r) => [r.submissionId, r]));
      setSubmissions((prev) => {
        const next = prev.map((s) => {
          const rec = map.get(s.id);
          return rec
            ? {
                ...s,
                status: rec.status,
                note: rec.note,
                reviewedBy: rec.reviewedBy,
                history: rec.history || s.history || [],
                emailLogs: rec.emailLogs || s.emailLogs || [],
                updatedAt: rec.updatedAt
              }
            : s;
        });
        setStats((prevStats) =>
          prevStats ? { ...prevStats, byStatus: recomputeStatusCounts(next) } : prevStats
        );
        return next;
      });

      setSelectedIds(new Set());
      const baseMsg = `Updated ${updatedCount} candidate${updatedCount === 1 ? '' : 's'} to ${STATUS_META[newStatus]?.label}`;
      if (autoEmailCount > 0 || autoEmailFailed > 0) {
        showToast(
          autoEmailFailed > 0 ? 'error' : 'success',
          `${baseMsg} (${autoEmailCount} email${autoEmailCount === 1 ? '' : 's'} sent${autoEmailFailed > 0 ? `, ${autoEmailFailed} failed` : ''})`
        );
      } else {
        showToast('success', baseMsg);
      }
      return true;
    } catch (err) {
      showToast('error', err.message || 'Bulk update encountered an error.');
      return false;
    } finally {
      setBulkBusy(false);
    }
  };

  const requestQuickDecision = ({ mode, submissionId, name, targetStatus }) => {
    setDecisionNoteInput('');
    setDecisionNoteError('');
    setDecisionIncludeNote(false);
    setPendingDecision({ mode, submissionId, name, targetStatus });
  };

  const submitPendingDecision = async (e) => {
    e.preventDefault();
    if (!pendingDecision) return;
    const trimmed = decisionNoteInput.trim();
    if (isNoteMandatory(pendingDecision.targetStatus) && !trimmed) {
      setDecisionNoteError('Please enter a mandatory note before confirming.');
      return;
    }

    let ok = false;
    if (pendingDecision.mode === 'bulk') {
      ok = await handleBulkStatus(pendingDecision.targetStatus, trimmed, decisionIncludeNote);
    } else {
      ok = await handleStatusChange(
        pendingDecision.submissionId,
        pendingDecision.targetStatus,
        trimmed,
        decisionIncludeNote
      );
    }

    if (ok) {
      setPendingDecision(null);
      setDecisionNoteInput('');
      setDecisionNoteError('');
      setDecisionIncludeNote(false);
    }
  };

  const openInterviewConfigModal = () => {
    setIvDate(cohortConfig.interviewDate || '');
    setIvTime(cohortConfig.interviewTime || '');
    setIvVenue(cohortConfig.interviewVenue || '');
    setIvCustomMsg(cohortConfig.interviewCustomMessage || '');
    setEmailModal({ mode: 'config_only' });
  };

  const openSendEmailModal = ({ emailType, targets }) => {
    const validTargets = (targets || []).filter(Boolean);
    if (validTargets.length === 0) {
      showToast('error', 'Select at least one candidate to send email.');
      return;
    }
    setIvDate(cohortConfig.interviewDate || '');
    setIvTime(cohortConfig.interviewTime || '');
    setIvVenue(cohortConfig.interviewVenue || '');
    setIvCustomMsg(cohortConfig.interviewCustomMessage || '');
    setIvSaveDefaults(true);
    setEmailIncludeNote(false);
    setSingleEmailInput(validTargets.length === 1 ? validTargets[0].summary?.email || '' : '');
    setEmailModal({
      mode: 'send',
      emailType,
      targets: validTargets
    });
  };

  const handleSubmitEmailModal = async (e) => {
    e.preventDefault();
    if (!emailModal) return;
    setSendingEmail(true);
    try {
      if (emailModal.mode === 'config_only') {
        const res = await fetch('/api/manage/interview-config', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-management-key': authToken
          },
          body: JSON.stringify({
            interviewDate: ivDate,
            interviewTime: ivTime,
            interviewVenue: ivVenue,
            interviewCustomMessage: ivCustomMsg
          })
        });
        const data = await parseJsonSafe(res);
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Failed to save interview schedule details.');
        }
        if (onConfigUpdated && data.config) onConfigUpdated(data.config);
        showToast('success', 'Interview schedule details saved.');
        setEmailModal(null);
        return;
      }

      const res = await fetch('/api/manage/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-management-key': authToken
        },
        body: JSON.stringify({
          ...(effectiveFormId ? { formId: effectiveFormId } : {}),
          emailType: emailModal.emailType,
          includeNote: Boolean(emailIncludeNote),
          interviewDate: ivDate,
          interviewTime: ivTime,
          interviewVenue: ivVenue,
          customMessage: ivCustomMsg,
          saveAsDefaultInterviewConfig: emailModal.emailType === 'interview_invite' && Boolean(ivSaveDefaults),
          candidates: emailModal.targets.map((sub, idx) => ({
            submissionId: sub.id,
            name: sub.summary?.name || '',
            email:
              emailModal.targets.length === 1 && idx === 0
                ? singleEmailInput.trim() || sub.summary?.email || ''
                : sub.summary?.email || '',
            domain: sub.summary?.domain || ''
          }))
        })
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to send email(s).');
      }

      if (data.cohortConfig && onConfigUpdated) {
        onConfigUpdated(data.cohortConfig);
      }

      if (Array.isArray(data.updatedRecords) && data.updatedRecords.length > 0) {
        const recMap = new Map(data.updatedRecords.map((r) => [r.submissionId, r]));
        setSubmissions((prev) =>
          prev.map((s) => {
            const rec = recMap.get(s.id);
            return rec ? { ...s, emailLogs: rec.emailLogs || s.emailLogs || [] } : s;
          })
        );
        if (activeCandidate && recMap.has(activeCandidate.id)) {
          const rec = recMap.get(activeCandidate.id);
          setActiveCandidate((prev) =>
            prev ? { ...prev, emailLogs: rec.emailLogs || prev.emailLogs || [] } : null
          );
        }
      }

      if (emailModal.targets.length > 1) {
        setSelectedIds(new Set());
      }

      if (data.failedCount > 0 && data.sentCount === 0) {
        const firstErr = Array.isArray(data.results) && data.results.find((r) => !r.ok)?.error;
        showToast('error', firstErr || 'Failed to send email.');
      } else {
        const msg = `Sent ${data.sentCount} email${data.sentCount === 1 ? '' : 's'}${data.failedCount > 0 ? ` (${data.failedCount} failed)` : ''}.`;
        showToast('success', msg);
      }
      setEmailModal(null);
    } catch (err) {
      showToast('error', err.message || 'Email request failed.');
    } finally {
      setSendingEmail(false);
    }
  };

  const EXPORT_STAGE_LABELS = {
    all: 'All Applicants',
    admin_queue: 'Shortlist Queue',
    pending: 'Pending',
    shortlisted: 'Shortlisted',
    shortlist_confirmed: 'Interview',
    present_queue: 'Present Queue',
    selected: 'Selected',
    not_shortlisted: 'Not Shortlisted',
    not_selected: 'Rejected'
  };

  const handleExportCSV = async (targetStatus = 'all') => {
    const normalizedStatus = targetStatus === 'admin_queue' ? 'shortlisted' : targetStatus || 'all';
    const suffixMap = {
      all: 'All_Applicants',
      pending: 'Pending',
      shortlisted: 'Shortlisted',
      shortlist_confirmed: 'Interview',
      present_queue: 'Present_Queue',
      selected: 'Selected',
      not_shortlisted: 'Not_Shortlisted',
      not_selected: 'Rejected'
    };
    const suffix = suffixMap[normalizedStatus] || 'Applicants';
    try {
      const formParam = effectiveFormId ? `&formId=${encodeURIComponent(effectiveFormId)}` : '';
      const res = await fetch(`/api/manage/export?status=${encodeURIComponent(normalizedStatus)}${formParam}`, {
        headers: { 'x-management-key': authToken }
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.message || 'Export failed.');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const slug = slugifyCohort(cohortConfig.cohortName) || 'cohort';
      link.setAttribute('download', `CodeLABS_${slug}_${suffix}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast('success', `${EXPORT_STAGE_LABELS[targetStatus] || suffix} CSV exported.`);
    } catch (err) {
      showToast('error', err.message || 'Unable to export CSV.');
    }
  };

  const primaryBreakdown = stats?.breakdowns?.[0] || null;

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = submissions.filter((sub) => {
      if (statusFilter === 'admin_queue') {
        if (sub.status !== 'shortlisted') return false;
      } else if (statusFilter === 'present_queue') {
        if (sub.status !== 'shortlist_confirmed' || !sub.attendance?.present) return false;
      } else if (statusFilter !== 'all' && sub.status !== statusFilter) {
        return false;
      }

      if (breakdownFilter !== 'all' && primaryBreakdown) {
        const ans = sub.answers.find((a) => a.questionId === primaryBreakdown.questionId);
        if (!ans || !ans.value.toLowerCase().includes(breakdownFilter.toLowerCase())) {
          return false;
        }
      }

      if (!q) return true;
      if (sub.id.toLowerCase().includes(q)) return true;
      if ((sub.note || '').toLowerCase().includes(q)) return true;
      if ((sub.reviewedBy || '').toLowerCase().includes(q)) return true;
      const qDigits = q.replace(/\D/g, '');
      if (qDigits.length >= 4) {
        const phoneDigits = String(sub.summary?.phone || '').replace(/\D/g, '');
        if (phoneDigits.includes(qDigits)) return true;
      }
      return sub.answers.some(
        (a) =>
          (a.value || '').toLowerCase().includes(q) ||
          (a.title || '').toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (statusFilter === 'present_queue') {
      sorted.sort((a, b) => {
        const ta = typeof a.attendance?.tokenNumber === 'number' ? a.attendance.tokenNumber : Number.MAX_SAFE_INTEGER;
        const tb = typeof b.attendance?.tokenNumber === 'number' ? b.attendance.tokenNumber : Number.MAX_SAFE_INTEGER;
        if (ta !== tb) return ta - tb;
        const ma = a.attendance?.markedAt ? new Date(a.attendance.markedAt).getTime() : Number.MAX_SAFE_INTEGER;
        const mb = b.attendance?.markedAt ? new Date(b.attendance.markedAt).getTime() : Number.MAX_SAFE_INTEGER;
        return ma - mb;
      });
    } else if (sortBy === 'oldest') {
      sorted.sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));
    } else if (sortBy === 'name') {
      sorted.sort((a, b) => a.summary.name.localeCompare(b.summary.name));
    } else if (sortBy === 'status') {
      sorted.sort((a, b) => a.status.localeCompare(b.status));
    } else {
      sorted.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    }
    return sorted;
  }, [submissions, statusFilter, breakdownFilter, primaryBreakdown, searchQuery, sortBy]);

  const openCandidateModal = useCallback((candidate) => {
    setActiveCandidate(candidate);
    setNoteDraft('');
    setNoteError('');
    setDrawerIncludeNote(false);
  }, []);

  const activeIndex = useMemo(() => {
    if (!activeCandidate) return -1;
    return filteredSubmissions.findIndex((s) => s.id === activeCandidate.id);
  }, [activeCandidate, filteredSubmissions]);

  const stepCandidate = useCallback(
    (delta) => {
      if (activeIndex < 0) return;
      const nextIdx = activeIndex + delta;
      if (nextIdx >= 0 && nextIdx < filteredSubmissions.length) {
        openCandidateModal(filteredSubmissions[nextIdx]);
      }
    },
    [activeIndex, filteredSubmissions, openCandidateModal]
  );

  // Lock scroll & handle Escape + Left/Right navigation in detail modal
  useEffect(() => {
    if (!activeCandidate) return undefined;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveCandidate(null);
      } else if (!['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        if (e.key === 'ArrowRight') stepCandidate(1);
        else if (e.key === 'ArrowLeft') stepCandidate(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeCandidate, stepCandidate]);

  const toggleSelectAllFiltered = () => {
    if (filteredSubmissions.length === 0) return;
    const allSelected = filteredSubmissions.every((s) => selectedIds.has(s.id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredSubmissions.map((s) => s.id)));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Superadmin Team Management Handlers
  const fetchStaffList = async () => {
    setStaffLoading(true);
    try {
      const res = await fetch('/api/manage/staff', {
        headers: { 'x-management-key': authToken }
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to load staff accounts.');
      }
      setStaffList(data.staff || []);
    } catch (err) {
      showToast('error', err.message || 'Could not load staff list.');
    } finally {
      setStaffLoading(false);
    }
  };

  const openTeamModal = () => {
    setEditingStaff(null);
    setNewUserId('');
    setNewDisplayName('');
    setNewPassword('');
    setNewRole('hiring_team');
    setNewScopeType('all');
    setNewAllowedDomains('');
    setTeamOpen(true);
    fetchStaffList();
  };

  const toggleDomainChip = (label) => {
    const current = newAllowedDomains
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.some((c) => c.toLowerCase() === label.toLowerCase());
    const next = exists
      ? current.filter((c) => c.toLowerCase() !== label.toLowerCase())
      : [...current, label];
    setNewAllowedDomains(next.join(', '));
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    setSavingStaff(true);
    try {
      const allowedArr = newAllowedDomains
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (editingStaff) {
        const body = {
          displayName: newDisplayName,
          role: newRole,
          scopeType: newRole === 'admin' ? 'all' : newScopeType,
          allowedDomains: newRole === 'admin' || newScopeType === 'all' ? [] : allowedArr
        };
        if (newPassword.trim()) body.password = newPassword.trim();

        const res = await fetch(`/api/manage/staff/${encodeURIComponent(editingStaff.userId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'x-management-key': authToken
          },
          body: JSON.stringify(body)
        });
        const data = await parseJsonSafe(res);
        if (!res.ok || !data.success) throw new Error(data.message || 'Update failed.');
        showToast('success', `Updated ${editingStaff.userId}`);
      } else {
        const res = await fetch('/api/manage/staff', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-management-key': authToken
          },
          body: JSON.stringify({
            userId: newUserId,
            displayName: newDisplayName,
            password: newPassword,
            role: newRole,
            scopeType: newRole === 'admin' ? 'all' : newScopeType,
            allowedDomains: newRole === 'admin' || newScopeType === 'all' ? [] : allowedArr
          })
        });
        const data = await parseJsonSafe(res);
        if (!res.ok || !data.success) throw new Error(data.message || 'Create failed.');
        showToast('success', `Created ${data.user.userId} (${ROLE_LABELS[data.user.role]})`);
      }

      setEditingStaff(null);
      setNewUserId('');
      setNewDisplayName('');
      setNewPassword('');
      setNewRole('hiring_team');
      setNewScopeType('all');
      setNewAllowedDomains('');
      await fetchStaffList();
    } catch (err) {
      showToast('error', err.message || 'Failed to save staff account.');
    } finally {
      setSavingStaff(false);
    }
  };

  const handleEditStaffRow = (staff) => {
    setEditingStaff(staff);
    setNewUserId(staff.userId);
    setNewDisplayName(staff.displayName || '');
    setNewPassword('');
    setNewRole(staff.role);
    setNewScopeType(staff.scopeType || 'all');
    setNewAllowedDomains((staff.allowedDomains || []).join(', '));
  };

  const handleToggleStaffActive = async (staff) => {
    try {
      const res = await fetch(`/api/manage/staff/${encodeURIComponent(staff.userId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-management-key': authToken
        },
        body: JSON.stringify({ active: !staff.active })
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) throw new Error(data.message);
      showToast('success', `${staff.userId} ${data.user.active ? 'enabled' : 'disabled'}`);
      fetchStaffList();
    } catch (err) {
      showToast('error', err.message || 'Toggle failed.');
    }
  };

  const handleDeleteStaff = async (userId) => {
    try {
      const res = await fetch(`/api/manage/staff/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: { 'x-management-key': authToken }
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) throw new Error(data.message);
      showToast('success', `Removed ${userId}`);
      fetchStaffList();
    } catch (err) {
      showToast('error', err.message || 'Delete failed.');
    }
  };

  // Superadmin Cohort Settings Handlers
  const openSettingsModal = async () => {
    setCfgName(cohortConfig.cohortName || 'Winter 2K27');
    setCfgFormId(cohortConfig.tallyFormId || 'e5aP7o');
    setCfgOpen(cohortConfig.intakesOpen !== false);
    setCfgStartAt(toLocalDatetimeInput(cohortConfig.intakeStartAt));
    setCfgEndAt(toLocalDatetimeInput(cohortConfig.intakeEndAt));
    setCfgUnlockAt(toLocalDatetimeInput(cohortConfig.selectionUnlockAt));
    setSettingsOpen(true);
    try {
      const res = await fetch('/api/manage/db-status', {
        headers: { 'x-management-key': authToken }
      });
      if (res.ok) {
        const data = await res.json();
        setDbInfo(data.db || null);
      }
    } catch {
      // ignore diagnostics error
    }
  };

  const handleSaveCohortSettings = async (e) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      const res = await fetch('/api/manage/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-management-key': authToken
        },
        body: JSON.stringify({
          cohortName: cfgName,
          tallyFormId: cfgFormId,
          intakesOpen: cfgOpen,
          intakeStartAt: fromIstDatetimeInput(cfgStartAt),
          intakeEndAt: fromIstDatetimeInput(cfgEndAt),
          selectionUnlockAt: fromIstDatetimeInput(cfgUnlockAt)
        })
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save cohort settings.');
      }
      if (onConfigUpdated && data.config) onConfigUpdated(data.config);
      showToast('success', `Active cohort updated to ${data.config.cohortName}`);
      setSettingsOpen(false);
      fetchData(authToken);
    } catch (err) {
      showToast('error', err.message || 'Could not save cohort settings.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleToggleImmediateClose = async (nextOpen) => {
    setSavingCfg(true);
    try {
      const res = await fetch('/api/manage/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-management-key': authToken
        },
        body: JSON.stringify({
          cohortName: cfgName,
          tallyFormId: cfgFormId,
          intakesOpen: nextOpen,
          intakeStartAt: fromIstDatetimeInput(cfgStartAt),
          intakeEndAt: fromIstDatetimeInput(cfgEndAt),
          selectionUnlockAt: fromIstDatetimeInput(cfgUnlockAt)
        })
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to update portal status.');
      }
      setCfgOpen(nextOpen);
      if (onConfigUpdated && data.config) onConfigUpdated(data.config);
      showToast('success', nextOpen ? 'Application portal reopened.' : 'Application portal closed immediately.');
    } catch (err) {
      showToast('error', err.message || 'Could not update portal status.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleResetCohortToEnv = async () => {
    setSavingCfg(true);
    try {
      const res = await fetch('/api/manage/config', {
        method: 'DELETE',
        headers: { 'x-management-key': authToken }
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to reset cohort settings.');
      }
      if (onConfigUpdated && data.config) onConfigUpdated(data.config);
      showToast('success', 'Reverted to Vercel environment defaults.');
      setSettingsOpen(false);
      fetchData(authToken);
    } catch (err) {
      showToast('error', err.message || 'Reset failed.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleResetDbCache = async () => {
    setResettingDb(true);
    try {
      const res = await fetch('/api/manage/db-reset', {
        method: 'POST',
        headers: { 'x-management-key': authToken }
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'DB reconnect failed.');
      }
      setDbInfo(data.db || null);
      showToast('success', data.db?.connected ? 'MongoDB reconnected cleanly.' : 'DB cache cleared.');
      fetchData(authToken);
    } catch (err) {
      showToast('error', err.message || 'DB reset failed.');
    } finally {
      setResettingDb(false);
    }
  };

  // Unauthenticated Passkey Gate
  if (!isAuthed) {
    return (
      <main className="section" style={{ minHeight: '76vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="container" style={{ maxWidth: '420px' }}>
          <div className="dash-card" style={{ padding: '2rem' }}>
            <div style={{ marginBottom: '1.35rem' }}>
              <div className="dash-kicker">
                CodeLABS &bull; {cohortConfig.cohortName}
              </div>
              <h1 className="dash-heading" style={{ fontSize: '1.65rem', marginTop: '0.3rem' }}>
                Management Portal
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', marginTop: '0.45rem' }}>
                Sign in with your authorized credentials to access the portal.
              </p>
            </div>

            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label htmlFor="manage-username" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                  Username
                </label>
                <input
                  id="manage-username"
                  type="text"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Enter username"
                  className="manage-input"
                  style={{ width: '100%' }}
                  autoComplete="username"
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor="manage-password" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                  Password
                </label>
                <input
                  id="manage-password"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter password..."
                  className="manage-input"
                  style={{ width: '100%' }}
                  autoComplete="current-password"
                />
              </div>

              {(authError || fetchError) && (
                <div className="manage-alert-error">
                  {authError || fetchError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading || loading}
                className="manage-btn-primary"
                style={{ width: '100%', padding: '0.68rem 1rem', justifyContent: 'center', marginTop: '0.2rem' }}
              >
                {authLoading ? 'Verifying...' : loading ? 'Loading Portal...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  const byStatus = stats?.byStatus || {
    pending: 0,
    shortlisted: 0,
    not_shortlisted: 0,
    shortlist_confirmed: 0,
    selected: 0,
    not_selected: 0
  };
  const maxDailyCount = Math.max(1, ...(stats?.byDate || []).map((d) => d.count));
  const allFilteredSelected =
    filteredSubmissions.length > 0 && filteredSubmissions.every((s) => selectedIds.has(s.id));

  const selectionUnlockDate = parseIstDate(cohortConfig.selectionUnlockAt);
  const selectionUnlockMs = selectionUnlockDate ? selectionUnlockDate.getTime() : NaN;
  const selectionLocked = Boolean(!Number.isNaN(selectionUnlockMs) && !isSuperadmin && Date.now() < selectionUnlockMs);

  // Helper for rendering inline table/card action buttons according to role, stage, and active tab
  const hasSentEmail = (sub, emailType) =>
    Array.isArray(sub?.emailLogs) && sub.emailLogs.some((l) => l.emailType === emailType);

  const getTabEmailType = (tab, candidateStatus) => {
    if (['shortlist_confirmed', 'all'].includes(tab) && candidateStatus === 'shortlist_confirmed') {
      return 'interview_invite';
    }
    if (['selected', 'all'].includes(tab) && candidateStatus === 'selected') return 'selected';
    if (['not_shortlisted', 'all'].includes(tab) && candidateStatus === 'not_shortlisted') {
      return 'not_shortlisted';
    }
    if (['not_selected', 'all'].includes(tab) && candidateStatus === 'not_selected') {
      return 'not_selected';
    }
    return null;
  };

  const renderSingleEmailButton = (sub, busy) => {
    if (!canApproveFinal) return null;
    const emailType = getTabEmailType(statusFilter, sub.status);
    if (!emailType) return null;
    const alreadySent = hasSentEmail(sub, emailType);
    const labelMap = {
      interview_invite: alreadySent ? 'Resend Interview' : 'Email Interview',
      selected: alreadySent ? 'Resend Selected' : 'Send Selected Email',
      not_shortlisted: alreadySent ? 'Resend Email' : 'Send Email',
      not_selected: alreadySent ? 'Resend Rejection' : 'Send Rejection Email'
    };
    const toneClassMap = {
      interview_invite: 'is-email-blue',
      selected: 'is-email-green',
      not_shortlisted: 'is-email-red',
      not_selected: 'is-email-red'
    };
    return (
      <button
        type="button"
        disabled={busy || sendingEmail}
        onClick={() => openSendEmailModal({ emailType, targets: [sub] })}
        className={`manage-act-btn is-lg ${alreadySent ? '' : toneClassMap[emailType] || 'is-confirmed'}`}
        title={alreadySent ? 'Email already logged; click to resend' : 'Send email notification'}
      >
        {labelMap[emailType] || 'Send Email'}
      </button>
    );
  };

  const renderRowDecisionButtons = (sub, busy) => {
    const isReviewed = sub.status !== 'pending';

    // Admin viewing Pending applications: read-only until Hiring Team shortlists
    if (!isReviewed && role === 'admin') {
      return (
        <button
          type="button"
          onClick={() => openCandidateModal(sub)}
          className="manage-act-btn"
          title="Read-only until shortlisted by Hiring Team"
        >
          View Only
        </button>
      );
    }

    // Rule 1: Unreviewed candidates must be opened/reviewed first before any decision buttons appear outside
    if (!isReviewed) {
      return (
        <button
          type="button"
          onClick={() => openCandidateModal(sub)}
          className="manage-act-btn is-shortlist is-current"
        >
          Review
        </button>
      );
    }

    if (role === 'hiring_team') {
      // Hiring team cannot re-edit already reviewed candidates
      return (
        <button
          type="button"
          onClick={() => openCandidateModal(sub)}
          className="manage-act-btn is-lg"
        >
          View
        </button>
      );
    }

    // Admin & Superadmin in Shortlist Queue (`admin_queue` / `shortlisted`): strictly Approve (to Interview) or Reject
    if (['admin_queue', 'shortlisted'].includes(statusFilter) && sub.status === 'shortlisted') {
      return (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => requestQuickDecision({ mode: 'single', submissionId: sub.id, name: sub.summary.name, targetStatus: 'shortlist_confirmed' })}
            className="manage-act-btn is-approve-white is-lg"
          >
            Approve
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => requestQuickDecision({ mode: 'single', submissionId: sub.id, name: sub.summary.name, targetStatus: 'not_shortlisted' })}
            className="manage-act-btn is-reject-black"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => openCandidateModal(sub)}
            className="manage-act-btn is-lg"
          >
            View
          </button>
        </>
      );
    }

    // Admin in Interview tab (`shortlist_confirmed`): Select or Reject (hidden while selectionLocked; Superadmin can also edit selected/not_selected)
    if (
      ['shortlist_confirmed', 'present_queue', 'selected', 'not_selected'].includes(statusFilter) &&
      (sub.status === 'shortlist_confirmed' || (isSuperadmin && ['selected', 'not_selected'].includes(sub.status)))
    ) {
      return (
        <>
          {renderSingleEmailButton(sub, busy)}
          {!selectionLocked && sub.attendance?.present && (
            <>
              <button
                type="button"
                disabled={busy}
                title="Select candidate"
                onClick={() => requestQuickDecision({ mode: 'single', submissionId: sub.id, name: sub.summary.name, targetStatus: 'selected' })}
                className="manage-act-btn is-approve-white is-lg"
              >
                Select
              </button>
              <button
                type="button"
                disabled={busy}
                title="Reject candidate"
                onClick={() => requestQuickDecision({ mode: 'single', submissionId: sub.id, name: sub.summary.name, targetStatus: 'not_selected' })}
                className="manage-act-btn is-reject-black"
              >
                Reject
              </button>
            </>
          )}
          {!selectionLocked && !sub.attendance?.present && sub.status === 'shortlist_confirmed' && (
            <button
              type="button"
              onClick={() => setStatusFilter('attendance')}
              className="manage-act-btn"
              title="Mark Present via QR Attendance before Select/Reject"
            >
              Needs Check-In
            </button>
          )}
          <button
            type="button"
            onClick={() => openCandidateModal(sub)}
            className="manage-act-btn is-lg"
          >
            View
          </button>
        </>
      );
    }

    if (['selected', 'not_selected'].includes(statusFilter) || (statusFilter === 'all' && ['shortlist_confirmed', 'selected', 'not_selected'].includes(sub.status))) {
      return (
        <>
          {renderSingleEmailButton(sub, busy)}
          <button
            type="button"
            onClick={() => openCandidateModal(sub)}
            className="manage-act-btn is-lg"
          >
            View
          </button>
        </>
      );
    }

    if (sub.status === 'not_shortlisted') {
      return (
        <>
          {renderSingleEmailButton(sub, busy)}
          <button
            type="button"
            disabled={busy}
            onClick={() => requestQuickDecision({ mode: 'single', submissionId: sub.id, name: sub.summary.name, targetStatus: 'shortlisted' })}
            className="manage-act-btn is-shortlist"
          >
            Shortlist
          </button>
          <button
            type="button"
            onClick={() => openCandidateModal(sub)}
            className="manage-act-btn"
          >
            View
          </button>
        </>
      );
    }

    return (
      <button
        type="button"
        onClick={() => openCandidateModal(sub)}
        className="manage-act-btn"
      >
        View
      </button>
    );
  };

  return (
    <main className="section manage-main">
      <div className="container">
        {toast && (
          <div className={`manage-toast ${toast.type === 'error' ? 'is-error' : 'is-success'}`}>
            {toast.message}
          </div>
        )}

        {/* Header Row */}
        <div className="manage-header-row">
          <div style={{ width: '100%' }}>
            <div className="manage-meta-row">
              <span className="manage-meta-tag is-ok">
                {ROLE_LABELS[role] || role} &bull; {currentUser?.userId || 'admin'}
              </span>
              {role === 'hiring_team' && currentUser?.scopeType === 'domains' && (
                <span className="manage-meta-tag">
                  Scope: {(currentUser.allowedDomains || []).join(', ') || 'None'}
                </span>
              )}
              <span className="manage-meta-tag manage-meta-hide-mobile">
                Form {formId || cohortConfig.tallyFormId}
              </span>
              <span className="manage-meta-tag">
                {getIntakeState(cohortConfig) === 'upcoming'
                  ? 'Not Open Yet'
                  : getIntakeState(cohortConfig) === 'open'
                    ? 'Intakes Open'
                    : 'Intakes Closed'}
              </span>
              {storageMode && (
                <span
                  className={`manage-meta-tag ${storageMode === 'mongodb' ? 'is-ok' : 'is-warn'}`}
                >
                  {storageMode === 'mongodb' ? 'MongoDB' : 'Temp DB'}
                </span>
              )}
              {lastSyncedAt && (
                <span className="manage-meta-tag manage-meta-hide-mobile" title="Reviews sync every 5s; Tally auto-refreshes every 2 minutes">
                  Synced {formatIstTime(lastSyncedAt)}
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="manage-meta-signout"
                title="Sign out of portal"
              >
                Sign Out
              </button>
            </div>
            <h1 className="dash-heading manage-page-title">
              {legacyMode ? 'Fall 2K26' : cohortConfig.cohortName}{' '}
              <span className="dash-heading-sub">{legacyMode ? 'Phase 2 Legacy Dashboard' : 'Hiring Dashboard'}</span>
            </h1>
          </div>

          <div className="manage-header-actions">
            {legacyMode && isSuperadmin && (
              <>
                <input
                  ref={legacyCsvInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    setImportingCsv(true);
                    try {
                      const text = await file.text();
                      const rows = parseCsvRows(text);
                      if (rows.length < 2) throw new Error('CSV has no candidate rows.');
                      const headers = rows[0].map((h) => h.toLowerCase());
                      const idxOf = (pats) => headers.findIndex((h) => pats.some((p) => p.test(h)));
                      const iSerial = idxOf([/s\.\s*no/i, /serial/i]);
                      const iId = idxOf([/submission\s*id/i, /^id$/i]);
                      const iName = idxOf([/name/i]);
                      const iRoll = idxOf([/roll/i]);
                      const iPhone = idxOf([/phone/i, /mobile/i]);
                      const iEmail = idxOf([/email/i]);
                      const iYear = idxOf([/year/i]);
                      const iDomain = idxOf([/domain/i]);
                      if (iId < 0) throw new Error('CSV must include a "Submission ID" column.');
                      const candidates = rows.slice(1).map((r) => ({
                        serialNo: iSerial >= 0 ? r[iSerial] || '' : '',
                        submissionId: r[iId] || '',
                        name: iName >= 0 ? r[iName] || '' : '',
                        rollNo: iRoll >= 0 ? r[iRoll] || '' : '',
                        phone: iPhone >= 0 ? r[iPhone] || '' : '',
                        email: iEmail >= 0 ? r[iEmail] || '' : '',
                        year: iYear >= 0 ? r[iYear] || '' : '',
                        domain: iDomain >= 0 ? r[iDomain] || '' : ''
                      })).filter((c) => c.submissionId);
                      const res = await fetch('/api/manage/legacy-import', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'x-management-key': authToken },
                        body: JSON.stringify({ formId: LEGACY_FALL_2026_FORM_ID, candidates })
                      });
                      const data = await parseJsonSafe(res);
                      if (!res.ok || !data.success) throw new Error(data.message || 'Import failed.');
                      showToast('success', `Imported ${data.imported} Fall 2K26 candidates.`);
                      fetchData(authToken);
                    } catch (err) {
                      showToast('error', err.message || 'Failed to import CSV.');
                    } finally {
                      setImportingCsv(false);
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={importingCsv}
                  onClick={() => legacyCsvInputRef.current?.click()}
                  className="manage-btn"
                >
                  {importingCsv ? 'Importing...' : 'Import CSV'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setShowAnalytics((v) => !v)}
              className={`manage-btn ${showAnalytics ? 'is-active' : ''}`}
            >
              {showAnalytics ? 'Hide Stats' : 'Analytics'}
            </button>
            {canApproveFinal && (
              <button
                type="button"
                onClick={openInterviewConfigModal}
                className="manage-btn"
              >
                Interview Schedule
              </button>
            )}
            {isSuperadmin && (
              <>
                <button
                  type="button"
                  onClick={openTeamModal}
                  className="manage-btn"
                >
                  Team &amp; Permissions
                </button>
                {!legacyMode && (
                  <button
                    type="button"
                    onClick={openSettingsModal}
                    className="manage-btn"
                  >
                    Cohort Settings
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => fetchData(authToken)}
              disabled={loading}
              className="manage-btn"
            >
              {loading ? 'Syncing...' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={() => handleExportCSV('all')}
              disabled={submissions.length === 0}
              className="manage-btn-primary"
            >
              Export All CSV
            </button>
            <select
              value=""
              disabled={submissions.length === 0}
              onChange={(e) => {
                if (e.target.value) {
                  handleExportCSV(e.target.value);
                  e.target.value = '';
                }
              }}
              className="manage-select"
              aria-label="Export CSV by Stage"
              title="Download CSV for a specific stage"
            >
              <option value="" disabled>
                Export Stage CSV...
              </option>
              <option value="all">All Applicants ({stats?.total ?? submissions.length})</option>
              <option value="pending">Pending ({byStatus.pending})</option>
              <option value="shortlisted">Reviewed ({byStatus.shortlisted})</option>
              <option value="shortlist_confirmed">Shortlisted ({byStatus.shortlist_confirmed})</option>
              <option value="present_queue">Present Queue ({submissions.filter((s) => s.status === 'shortlist_confirmed' && s.attendance?.present).length})</option>
              <option value="selected">Selected ({byStatus.selected})</option>
              <option value="not_shortlisted">Not Shortlisted ({byStatus.not_shortlisted})</option>
              <option value="not_selected">Rejected ({byStatus.not_selected})</option>
            </select>
          </div>
        </div>

        {/* Error Banner */}
        {fetchError && (
          <div className="manage-alert-error" style={{ marginBottom: '1rem' }}>
            <strong>Could not load submissions:</strong> {fetchError}
          </div>
        )}

        {/* Modern Stat Showcase */}
        <div className="dash-stats-grid">
          {[
            { key: 'all', label: 'Total Applicants', value: stats?.total ?? 0, sub: `${stats?.completed ?? 0} completed`, dot: '#fafafa' },
            { key: 'pending', label: 'Pending Review', value: byStatus.pending, sub: 'Review application', dot: '#71717a' },
            { key: 'shortlisted', label: 'Reviewed', value: byStatus.shortlisted, sub: 'Confirm shortlisting', dot: '#facc15' },
            { key: 'shortlist_confirmed', label: 'Shortlisted', value: byStatus.shortlist_confirmed, sub: 'Confirm for interview', dot: '#38bdf8' },
            {
              key: 'attendance',
              label: 'Attendance',
              value: submissions.filter((s) => s.status === 'shortlist_confirmed' && s.attendance?.present).length,
              sub: byStatus.shortlist_confirmed
                ? `${submissions.filter((s) => s.status === 'shortlist_confirmed' && s.attendance?.present).length}/${byStatus.shortlist_confirmed} QR check-in`
                : 'QR check-in',
              dot: '#0ea5e9'
            },
            {
              key: 'present_queue',
              label: 'Present',
              value: submissions.filter((s) => s.status === 'shortlist_confirmed' && s.attendance?.present).length,
              sub: 'Tokenized queue',
              dot: '#34d399'
            },
            { key: 'selected', label: 'Final Selected', value: byStatus.selected, sub: stats?.total ? `${Math.round((byStatus.selected / stats.total) * 100)}% selection rate` : '0% rate', dot: '#10b981' },
            { key: 'not_selected', label: 'Rejected', value: byStatus.not_shortlisted + byStatus.not_selected, sub: `${byStatus.not_shortlisted} not shortlisted • ${byStatus.not_selected} rejected`, dot: '#f43f5e' }
          ].map((kpi) => {
            const pct = stats?.total && kpi.key !== 'all' ? Math.round((kpi.value / stats.total) * 100) : null;
            return (
              <button
                key={kpi.key}
                type="button"
                onClick={() => setStatusFilter(kpi.key)}
                className={`dash-card dash-stat-card ${statusFilter === kpi.key ? 'is-selected' : ''}`}
              >
                <div className="dash-stat-top">
                  <span className="dash-stat-label">
                    <span className="dash-dot" style={{ background: kpi.dot }} />
                    {kpi.label}
                  </span>
                  {pct !== null && <span className="dash-stat-pct">{pct}%</span>}
                </div>
                <div className="dash-stat-value">{kpi.value}</div>
                <div className="dash-stat-sub">{kpi.sub}</div>
              </button>
            );
          })}
        </div>

        {/* Hiring Pipeline Distribution Bar */}
        {stats && stats.total > 0 && (
          <div className="dash-card dash-pipeline-card">
            <div className="dash-pipeline-header">
              <span>Pipeline Distribution</span>
              <span className="dash-pipeline-meta">
                {Math.round(((stats.total - byStatus.pending) / stats.total) * 100)}% reviewed ({stats.total - byStatus.pending}/{stats.total})
              </span>
            </div>
            <div className="dash-pipeline-track">
              {[
                { count: byStatus.selected, color: '#34d399', label: 'Selected' },
                { count: byStatus.shortlist_confirmed, color: '#38bdf8', label: 'Interview' },
                { count: byStatus.shortlisted, color: '#facc15', label: 'Shortlisted' },
                { count: byStatus.pending, color: '#3f3f46', label: 'Pending' },
                { count: byStatus.not_shortlisted, color: '#fb923c', label: 'Not Shortlisted' },
                { count: byStatus.not_selected, color: '#f43f5e', label: 'Rejected' }
              ]
                .filter((seg) => seg.count > 0)
                .map((seg) => (
                  <div
                    key={seg.label}
                    title={`${seg.label}: ${seg.count}`}
                    style={{
                      width: `${(seg.count / stats.total) * 100}%`,
                      background: seg.color,
                      height: '100%'
                    }}
                  />
                ))}
            </div>
          </div>
        )}

        {/* Collapsible Analytics Panel */}
        {showAnalytics && stats && (stats.byDate.length > 0 || stats.breakdowns.length > 0 || stats.byDomain?.items?.length > 0) && (
          <div className="manage-analytics-grid">
            {stats.byDate.length > 0 && (
              <div className="dash-card manage-panel">
                <div className="manage-panel-title">Submissions by Day</div>
                <div className="manage-bar-chart">
                  {stats.byDate.slice(-14).map((d) => {
                    const pct = Math.max(8, Math.round((d.count / maxDailyCount) * 100));
                    return (
                      <div key={d.date} className="manage-bar-col" title={`${d.date}: ${d.count}`}>
                        <span className="manage-bar-count">{d.count}</span>
                        <div className="manage-bar-track">
                          <div className="manage-bar-fill" style={{ height: `${pct}%` }} />
                        </div>
                        <span className="manage-bar-date">{d.date.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {stats.byDomain?.items?.length > 0 && (
              <div className="dash-card manage-panel">
                <div className="manage-panel-title">Applications by Domain</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.8rem' }}>
                  {stats.byDomain.items.map((item) => {
                    const pct = stats.byDomain.totalResponses
                      ? Math.round((item.count / stats.byDomain.totalResponses) * 100)
                      : 0;
                    const shortLabel = item.label.replace(/\s*\(Track:.*\)$/i, '').trim();
                    return (
                      <div key={item.label} title={item.label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.25rem', gap: '0.5rem' }}>
                          <span style={{ color: '#fafafa', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {shortLabel}
                          </span>
                          <span style={{ color: '#a1a1aa', fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div style={{ height: '5px', background: '#27272a', borderRadius: '2px', overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: '#38bdf8', borderRadius: '2px' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {stats.breakdowns
              .filter((bd) => !/which\s*domain|primary\s*focus|^domain$/i.test(bd.title || ''))
              .slice(0, 4)
              .map((bd) => (
                <div key={bd.questionId} className="dash-card manage-panel">
                  <div className="manage-panel-title" title={bd.title}>
                    {bd.title}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.8rem' }}>
                    {bd.items.slice(0, 8).map((item) => {
                      const pct = bd.totalResponses ? Math.round((item.count / bd.totalResponses) * 100) : 0;
                      return (
                        <div key={item.label}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.25rem', gap: '0.5rem' }}>
                            <span style={{ color: '#fafafa', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.label}
                            </span>
                            <span style={{ color: '#a1a1aa', fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                              {item.count} ({pct}%)
                            </span>
                          </div>
                          <div style={{ height: '5px', background: '#27272a', borderRadius: '2px', overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: '#fafafa', borderRadius: '2px' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* Workspace Card */}
        <div className="dash-card manage-workspace-card">
          {/* Toolbar */}
          <div className="manage-toolbar">
            <div className="manage-filter-tabs">
              {[
                ...(role !== 'hiring_team'
                  ? [{ key: 'admin_queue', label: `Review Queue (${byStatus.shortlisted})` }]
                  : []),
                { key: 'pending', label: role === 'admin' ? `Pending (View Only: ${byStatus.pending})` : `Pending (${byStatus.pending})` },
                { key: 'shortlist_confirmed', label: `Shortlisted (${byStatus.shortlist_confirmed})` },
                {
                  key: 'attendance',
                  label: `Attendance (${submissions.filter((s) => s.status === 'shortlist_confirmed' && s.attendance?.present).length}/${byStatus.shortlist_confirmed})`
                },
                {
                  key: 'present_queue',
                  label: `Present (${submissions.filter((s) => s.status === 'shortlist_confirmed' && s.attendance?.present).length})`
                },
                { key: 'selected', label: `Selected (${byStatus.selected})` },
                { key: 'not_shortlisted', label: `Not Shortlisted (${byStatus.not_shortlisted})` },
                { key: 'not_selected', label: `Rejected (${byStatus.not_selected})` },
                ...(role === 'hiring_team'
                  ? [{ key: 'shortlisted', label: `Reviewed (${byStatus.shortlisted})` }]
                  : []),
                { key: 'all', label: `All (${stats?.total ?? submissions.length})` }
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`manage-tab-btn ${statusFilter === tab.key ? 'is-active' : ''}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {statusFilter !== 'attendance' && (
              <div className="manage-search-group">
              {primaryBreakdown && (
                <select
                  value={breakdownFilter}
                  onChange={(e) => setBreakdownFilter(e.target.value)}
                  className="manage-select"
                  aria-label={`Filter by ${primaryBreakdown.title}`}
                >
                  <option value="all">All {primaryBreakdown.title}</option>
                  {primaryBreakdown.items.map((item) => (
                    <option key={item.label} value={item.label}>
                      {item.label} ({item.count})
                    </option>
                  ))}
                </select>
              )}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="manage-select"
                aria-label="Sort submissions"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="name">Name (A–Z)</option>
                <option value="status">Status</option>
              </select>
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search (press /)..."
                className="manage-input manage-search-input"
              />
              {statusFilter !== 'all' && (
                <button
                  type="button"
                  disabled={filteredSubmissions.length === 0}
                  onClick={() => handleExportCSV(statusFilter)}
                  className="manage-btn"
                  title={`Download CSV of ${EXPORT_STAGE_LABELS[statusFilter] || statusFilter} candidates`}
                >
                  Export {EXPORT_STAGE_LABELS[statusFilter] || 'Stage'} CSV
                </button>
              )}
            </div>
            )}
          </div>

          {/* Interview Schedule Banner (Interview tab, Admin/Superadmin) */}
          {canApproveFinal && statusFilter === 'shortlist_confirmed' && (
            <div style={{
              background: 'rgba(56, 189, 248, 0.06)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              color: '#e4e4e7',
              padding: '0.75rem 0.95rem',
              borderRadius: '8px',
              fontSize: '0.82rem',
              marginBottom: '0.85rem',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.75rem',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Configured Interview Details
                </div>
                <div style={{ color: '#e4e4e7' }}>
                  <strong>Date:</strong> {cohortConfig.interviewDate || 'Not set'} &bull;{' '}
                  <strong>Time:</strong> {cohortConfig.interviewTime || 'Not set'} &bull;{' '}
                  <strong>Venue:</strong> {cohortConfig.interviewVenue || 'Not set'}
                  {cohortConfig.interviewCustomMessage ? ' • Custom message set' : ''}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={openInterviewConfigModal}
                  className="manage-act-btn is-lg"
                >
                  Edit Schedule &amp; Message
                </button>
                {filteredSubmissions.some((s) => s.status === 'shortlist_confirmed' && !hasSentEmail(s, 'interview_invite')) && (
                  <button
                    type="button"
                    onClick={() =>
                      openSendEmailModal({
                        emailType: 'interview_invite',
                        targets: filteredSubmissions.filter(
                          (s) => s.status === 'shortlist_confirmed' && !hasSentEmail(s, 'interview_invite')
                        )
                      })
                    }
                    className="manage-act-btn is-approve-white is-lg"
                  >
                    Email Pending ({filteredSubmissions.filter((s) => s.status === 'shortlist_confirmed' && !hasSentEmail(s, 'interview_invite')).length})
                  </button>
                )}
                {legacyMode && filteredSubmissions.some((s) => s.status === 'shortlist_confirmed' && !hasSentEmail(s, 'whatsapp_invite')) && (
                  <button
                    type="button"
                    onClick={() =>
                      openSendEmailModal({
                        emailType: 'whatsapp_invite',
                        targets: filteredSubmissions.filter(
                          (s) => s.status === 'shortlist_confirmed' && !hasSentEmail(s, 'whatsapp_invite')
                        )
                      })
                    }
                    className="manage-act-btn is-approve-white is-lg"
                  >
                    Send WhatsApp Invite ({filteredSubmissions.filter((s) => s.status === 'shortlist_confirmed' && !hasSentEmail(s, 'whatsapp_invite')).length})
                  </button>
                )}
                {legacyMode && filteredSubmissions.some((s) => s.status === 'shortlist_confirmed' && !hasSentEmail(s, 'interview_qr_pass')) && (
                  <button
                    type="button"
                    onClick={() =>
                      openSendEmailModal({
                        emailType: 'interview_qr_pass',
                        targets: filteredSubmissions.filter(
                          (s) => s.status === 'shortlist_confirmed' && !hasSentEmail(s, 'interview_qr_pass')
                        )
                      })
                    }
                    className="manage-act-btn is-lg"
                  >
                    Send QR Pass ({filteredSubmissions.filter((s) => s.status === 'shortlist_confirmed' && !hasSentEmail(s, 'interview_qr_pass')).length})
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Selection Date Lock Notice */}
          {selectionLocked && statusFilter === 'shortlist_confirmed' && (
            <div style={{
              background: '#18181b',
              border: '1px solid #3f3f46',
              color: '#e4e4e7',
              padding: '0.6rem 0.85rem',
              borderRadius: '6px',
              fontSize: '0.8rem',
              marginBottom: '0.85rem'
            }}>
              Interview selection &amp; rejection unlocks on <strong>{formatDateTime(cohortConfig.selectionUnlockAt)}</strong>.
            </div>
          )}

          {/* Bulk Action Bar */}
          {statusFilter !== 'attendance' && selectedIds.size > 0 && (
            <div className="manage-bulk-bar">
              <span className="manage-bulk-count">
                {selectedIds.size} selected
              </span>
              <div className="manage-bulk-actions">
                {role === 'hiring_team' ? (
                  statusFilter === 'pending' ? (
                    <>
                      <button type="button" disabled={bulkBusy} onClick={() => requestQuickDecision({ mode: 'bulk', targetStatus: 'shortlisted' })} className="manage-act-btn is-approve-white">
                        Shortlist
                      </button>
                      <button type="button" disabled={bulkBusy} onClick={() => requestQuickDecision({ mode: 'bulk', targetStatus: 'not_shortlisted' })} className="manage-act-btn is-reject-black">
                        Reject
                      </button>
                    </>
                  ) : null
                ) : ['shortlist_confirmed', 'present_queue'].includes(statusFilter) ? (
                  <>
                    <button
                      type="button"
                      disabled={bulkBusy || sendingEmail}
                      onClick={() =>
                        openSendEmailModal({
                          emailType: 'interview_invite',
                          targets: submissions.filter((s) => selectedIds.has(s.id) && s.status === 'shortlist_confirmed')
                        })
                      }
                      className="manage-act-btn is-approve-white is-lg"
                    >
                      Send Interview Email
                    </button>
                    {legacyMode && (
                      <>
                        <button
                          type="button"
                          disabled={bulkBusy || sendingEmail}
                          onClick={() =>
                            openSendEmailModal({
                              emailType: 'whatsapp_invite',
                              targets: submissions.filter((s) => selectedIds.has(s.id) && s.status === 'shortlist_confirmed')
                            })
                          }
                          className="manage-act-btn is-approve-white is-lg"
                        >
                          Send WhatsApp Invite
                        </button>
                        <button
                          type="button"
                          disabled={bulkBusy || sendingEmail}
                          onClick={() =>
                            openSendEmailModal({
                              emailType: 'interview_qr_pass',
                              targets: submissions.filter((s) => selectedIds.has(s.id) && s.status === 'shortlist_confirmed')
                            })
                          }
                          className="manage-act-btn is-lg"
                        >
                          Send QR Pass
                        </button>
                      </>
                    )}
                    {!selectionLocked && (
                      <>
                        <button
                          type="button"
                          disabled={
                            bulkBusy ||
                            submissions.some(
                              (s) => selectedIds.has(s.id) && s.status === 'shortlist_confirmed' && !s.attendance?.present
                            )
                          }
                          title={
                            submissions.some(
                              (s) => selectedIds.has(s.id) && s.status === 'shortlist_confirmed' && !s.attendance?.present
                            )
                              ? 'All selected candidates must be marked Present in Attendance first'
                              : 'Select checked-in candidates'
                          }
                          onClick={() => requestQuickDecision({ mode: 'bulk', targetStatus: 'selected' })}
                          className="manage-act-btn is-select"
                        >
                          Select
                        </button>
                        <button
                          type="button"
                          disabled={
                            bulkBusy ||
                            submissions.some(
                              (s) => selectedIds.has(s.id) && s.status === 'shortlist_confirmed' && !s.attendance?.present
                            )
                          }
                          title={
                            submissions.some(
                              (s) => selectedIds.has(s.id) && s.status === 'shortlist_confirmed' && !s.attendance?.present
                            )
                              ? 'All selected candidates must be marked Present in Attendance first'
                              : 'Reject checked-in candidates'
                          }
                          onClick={() => requestQuickDecision({ mode: 'bulk', targetStatus: 'not_selected' })}
                          className="manage-act-btn is-not-select"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </>
                ) : statusFilter === 'selected' ? (
                  <>
                    <button
                      type="button"
                      disabled={bulkBusy || sendingEmail}
                      onClick={() =>
                        openSendEmailModal({
                          emailType: 'selected',
                          targets: submissions.filter((s) => selectedIds.has(s.id) && s.status === 'selected')
                        })
                      }
                      className="manage-act-btn is-approve-white is-lg"
                    >
                      Send Selected Email
                    </button>
                    {isSuperadmin && (
                      <button type="button" disabled={bulkBusy || selectionLocked} onClick={() => requestQuickDecision({ mode: 'bulk', targetStatus: 'not_selected' })} className="manage-act-btn is-not-select">
                        Reject
                      </button>
                    )}
                  </>
                ) : statusFilter === 'not_selected' ? (
                  <>
                    <button
                      type="button"
                      disabled={bulkBusy || sendingEmail}
                      onClick={() =>
                        openSendEmailModal({
                          emailType: 'not_selected',
                          targets: submissions.filter((s) => selectedIds.has(s.id) && s.status === 'not_selected')
                        })
                      }
                      className="manage-act-btn is-reject-black is-lg"
                    >
                      Send Rejection Email
                    </button>
                    {isSuperadmin && (
                      <button type="button" disabled={bulkBusy || selectionLocked} onClick={() => requestQuickDecision({ mode: 'bulk', targetStatus: 'selected' })} className="manage-act-btn is-select">
                        Select
                      </button>
                    )}
                  </>
                ) : statusFilter === 'not_shortlisted' ? (
                  <>
                    <button
                      type="button"
                      disabled={bulkBusy || sendingEmail}
                      onClick={() =>
                        openSendEmailModal({
                          emailType: 'not_shortlisted',
                          targets: submissions.filter((s) => selectedIds.has(s.id) && s.status === 'not_shortlisted')
                        })
                      }
                      className="manage-act-btn is-reject-black is-lg"
                    >
                      Send Not Shortlisted Email
                    </button>
                    <button type="button" disabled={bulkBusy} onClick={() => requestQuickDecision({ mode: 'bulk', targetStatus: 'shortlist_confirmed' })} className="manage-act-btn is-confirmed">
                      Approve
                    </button>
                  </>
                ) : (
                  <>
                    {isSuperadmin && (
                      <button type="button" disabled={bulkBusy} onClick={() => requestQuickDecision({ mode: 'bulk', targetStatus: 'shortlisted' })} className="manage-act-btn is-shortlist">
                        Shortlist
                      </button>
                    )}
                    <button type="button" disabled={bulkBusy} onClick={() => requestQuickDecision({ mode: 'bulk', targetStatus: 'shortlist_confirmed' })} className="manage-act-btn is-confirmed">
                      Approve
                    </button>
                    <button type="button" disabled={bulkBusy} onClick={() => requestQuickDecision({ mode: 'bulk', targetStatus: 'not_shortlisted' })} className="manage-act-btn is-not-shortlist">
                      Reject
                    </button>
                  </>
                )}
                {isSuperadmin && (
                  <button type="button" disabled={bulkBusy} onClick={() => handleBulkStatus('pending', '')} className="manage-act-btn">
                    Reset Pending
                  </button>
                )}
                <button type="button" onClick={() => setSelectedIds(new Set())} className="manage-act-btn">
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Content */}
          {statusFilter === 'attendance' ? (
            <AttendanceScannerPanel
              submissions={submissions}
              authToken={authToken}
              formId={effectiveFormId || undefined}
              showToast={showToast}
              onOpenCandidate={openCandidateModal}
              onAttendanceUpdated={(rec) => {
                setSubmissions((prev) =>
                  prev.map((s) =>
                    s.id === rec.submissionId ? { ...s, attendance: rec.attendance } : s
                  )
                );
                if (activeCandidate && activeCandidate.id === rec.submissionId) {
                  setActiveCandidate((prev) =>
                    prev ? { ...prev, attendance: rec.attendance } : null
                  );
                }
              }}
            />
          ) : loading && submissions.length === 0 ? (
            <div className="manage-empty-state">
              Fetching submissions from Tally API...
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="manage-empty-state">
              No submissions match your current filters.
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="manage-table-wrap manage-desktop-only">
                <table className="manage-table">
                  <thead>
                    <tr>
                      <th style={{ width: '36px' }}>
                        <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          onChange={toggleSelectAllFiltered}
                          aria-label="Select all visible candidates"
                          className="manage-checkbox"
                        />
                      </th>
                      <th>Candidate</th>
                      <th>Roll No / Email</th>
                      <th>Track / Info</th>
                      <th>Reviewed By</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubmissions.map((sub) => {
                      const meta = STATUS_META[sub.status] || STATUS_META.pending;
                      const busy = updatingId === sub.id || bulkBusy;
                      const checked = selectedIds.has(sub.id);
                      return (
                        <tr key={sub.id} className={checked ? 'is-checked' : ''}>
                          <td>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelectOne(sub.id)}
                              aria-label={`Select ${sub.summary.name}`}
                              className="manage-checkbox"
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => openCandidateModal(sub)}
                              className="manage-candidate-btn"
                            >
                              {sub.summary.name}
                            </button>
                            <div style={{ fontSize: '0.75rem', color: '#a1a1aa', fontFamily: 'var(--font-sans)', marginTop: '0.18rem', whiteSpace: 'nowrap' }}>
                              ID: {sub.id}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontSize: '0.86rem', color: 'var(--text-primary)', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
                              {sub.summary.rollNo || '—'}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.12rem' }}>
                              {sub.summary.email || '—'}
                            </div>
                          </td>
                          <td>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                              {sub.summary.domain || (sub.answers[0]?.value ? sub.answers[0].value : '—')}
                            </div>
                            {sub.summary.year && (
                              <div style={{ fontSize: '0.82rem', color: '#d4d4d8', marginTop: '0.12rem' }}>
                                {sub.summary.year}
                              </div>
                            )}
                          </td>
                          <td>
                            <div style={{ fontSize: '0.82rem', color: sub.reviewedBy ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: sub.reviewedBy ? 500 : 400 }}>
                              {sub.reviewedBy || '—'}
                            </div>
                            {sub.note && (
                              <div className="manage-row-note">
                                {sub.note.length > 42 ? `${sub.note.slice(0, 42)}...` : sub.note}
                              </div>
                            )}
                          </td>
                          <td>
                            <span
                              className="manage-status-badge"
                              style={{
                                color: meta.color,
                                background: meta.bg,
                                borderColor: meta.border
                              }}
                            >
                              {meta.label}
                            </span>
                            {sub.attendance?.present && (
                              <div style={{ fontSize: '0.68rem', fontFamily: 'var(--font-mono)', color: '#34d399', marginTop: '0.25rem' }}>
                                {sub.attendance.tokenNumber ? `Token #${sub.attendance.tokenNumber}` : 'Present'}
                              </div>
                            )}
                            {Array.isArray(sub.emailLogs) && sub.emailLogs.length > 0 && (
                              <div style={{ fontSize: '0.68rem', fontFamily: 'var(--font-mono)', color: '#a1a1aa', marginTop: '0.25rem' }}>
                                &#9993; {EMAIL_TYPE_META[sub.emailLogs[sub.emailLogs.length - 1].emailType]?.label || 'Email Sent'}
                              </div>
                            )}
                          </td>
                          <td>
                            <div className="manage-row-actions">
                              {renderRowDecisionButtons(sub, busy)}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="manage-mobile-list manage-mobile-only">
                <div className="manage-mobile-select-all">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      className="manage-checkbox"
                    />
                    <span>Select all ({filteredSubmissions.length})</span>
                  </label>
                </div>

                {filteredSubmissions.map((sub) => {
                  const meta = STATUS_META[sub.status] || STATUS_META.pending;
                  const busy = updatingId === sub.id || bulkBusy;
                  const checked = selectedIds.has(sub.id);
                  const isReviewed = sub.status !== 'pending';
                  return (
                    <div key={sub.id} className={`manage-mobile-card ${checked ? 'is-checked' : ''}`}>
                      <div className="manage-mobile-card-top">
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', minWidth: 0 }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelectOne(sub.id)}
                            className="manage-checkbox"
                            style={{ marginTop: '3px' }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <button
                              type="button"
                              onClick={() => openCandidateModal(sub)}
                              className="manage-candidate-btn"
                            >
                              {sub.summary.name}
                            </button>
                            <div className="manage-mobile-sub">
                              {sub.summary.email || sub.id}
                            </div>
                          </div>
                        </div>
                        <span
                          className="manage-status-badge"
                          style={{
                            color: meta.color,
                            background: meta.bg,
                            borderColor: meta.border,
                            flexShrink: 0
                          }}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <div className="manage-mobile-meta">
                        <span>{sub.summary.domain || sub.answers[0]?.value || '—'}</span>
                        <span>&bull;</span>
                        <span>{formatShortDate(sub.submittedAt)}</span>
                        {sub.reviewedBy && (
                          <>
                            <span>&bull;</span>
                            <span>by {sub.reviewedBy}</span>
                          </>
                        )}
                      </div>

                      {sub.note && (
                        <div className="manage-row-note" style={{ marginBottom: '0.6rem' }}>
                          Note: {sub.note}
                        </div>
                      )}
                      {sub.attendance?.present && (
                        <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: '#34d399', marginBottom: '0.45rem' }}>
                          {sub.attendance.tokenNumber ? `Token #${sub.attendance.tokenNumber} • ` : ''}Interview Present{sub.attendance.markedBy ? ` (by ${sub.attendance.markedBy})` : ''}
                        </div>
                      )}
                      {Array.isArray(sub.emailLogs) && sub.emailLogs.length > 0 && (
                        <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: '#a1a1aa', marginBottom: '0.5rem' }}>
                          &#9993; Sent: {sub.emailLogs.map((l) => EMAIL_TYPE_META[l.emailType]?.label || l.emailType).join(', ')}
                        </div>
                      )}

                      {!isReviewed || role === 'hiring_team' ? (
                        <button
                          type="button"
                          onClick={() => openCandidateModal(sub)}
                          className={`manage-btn ${role === 'admin' || isReviewed ? '' : 'is-active'}`}
                          style={{ width: '100%', justifyContent: 'center' }}
                        >
                          {role === 'admin'
                            ? 'View Only (Awaiting Hiring Team)'
                            : isReviewed
                              ? 'View Application (Reviewed)'
                              : 'Review Application'}
                        </button>
                      ) : (
                        <>
                          <div className="manage-mobile-actions">
                            {['admin_queue', 'shortlisted'].includes(statusFilter) && sub.status === 'shortlisted' ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => requestQuickDecision({ mode: 'single', submissionId: sub.id, name: sub.summary.name, targetStatus: 'shortlist_confirmed' })}
                                  className="manage-act-btn is-confirmed is-current"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => requestQuickDecision({ mode: 'single', submissionId: sub.id, name: sub.summary.name, targetStatus: 'not_shortlisted' })}
                                  className="manage-act-btn is-not-shortlist"
                                >
                                  Reject
                                </button>
                              </>
                            ) : ['shortlist_confirmed', 'present_queue', 'selected', 'not_selected'].includes(statusFilter) &&
                              (sub.status === 'shortlist_confirmed' || (isSuperadmin && ['selected', 'not_selected'].includes(sub.status))) ? (
                              <>
                                {renderSingleEmailButton(sub, busy)}
                                {!selectionLocked && sub.attendance?.present && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => requestQuickDecision({ mode: 'single', submissionId: sub.id, name: sub.summary.name, targetStatus: 'selected' })}
                                      className={`manage-act-btn is-select ${sub.status === 'selected' ? 'is-current' : ''}`}
                                    >
                                      Select
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => requestQuickDecision({ mode: 'single', submissionId: sub.id, name: sub.summary.name, targetStatus: 'not_selected' })}
                                      className={`manage-act-btn is-not-select ${sub.status === 'not_selected' ? 'is-current' : ''}`}
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}
                                {!selectionLocked && !sub.attendance?.present && sub.status === 'shortlist_confirmed' && (
                                  <button
                                    type="button"
                                    onClick={() => setStatusFilter('attendance')}
                                    className="manage-act-btn"
                                  >
                                    Needs Check-In
                                  </button>
                                )}
                              </>
                            ) : ['selected', 'not_selected', 'not_shortlisted'].includes(statusFilter) ||
                              (statusFilter === 'all' && ['shortlist_confirmed', 'selected', 'not_selected', 'not_shortlisted'].includes(sub.status)) ? (
                              renderSingleEmailButton(sub, busy)
                            ) : null}
                          </div>
                          <button
                            type="button"
                            onClick={() => openCandidateModal(sub)}
                            className="manage-btn"
                            style={{ width: '100%', justifyContent: 'center', marginTop: '0.45rem' }}
                          >
                            View Full Application
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Candidate Detail Modal */}
      {activeCandidate &&
        ReactDOM.createPortal(
          <div className="manage-modal-backdrop" onClick={() => setActiveCandidate(null)}>
            <div
              className="dash-card manage-modal-card"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Candidate Details"
            >
              <div className="manage-modal-header">
                <div>
                  <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    {activeIndex >= 0 ? `${activeIndex + 1} / ${filteredSubmissions.length} • ` : ''}
                    ID {activeCandidate.id} &bull; {formatDateTime(activeCandidate.submittedAt)}
                    {activeCandidate.reviewedBy ? ` • Reviewed by ${activeCandidate.reviewedBy}` : ''}
                  </div>
                  <h2 className="dash-modal-title">
                    {activeCandidate.summary.name}
                  </h2>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() => stepCandidate(-1)}
                    className="manage-btn"
                    title="Previous candidate (Left Arrow)"
                  >
                    &larr;
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex < 0 || activeIndex >= filteredSubmissions.length - 1}
                    onClick={() => stepCandidate(1)}
                    className="manage-btn"
                    title="Next candidate (Right Arrow)"
                  >
                    &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCandidate(null)}
                    className="manage-btn"
                  >
                    Close
                  </button>
                </div>
              </div>

              {/* Latest Note Only at Top of Application */}
              {activeCandidate.note && (
                <div
                  style={{
                    marginBottom: '1.35rem',
                    background: '#111113',
                    border: '1px solid #27272a',
                    borderLeft: `3px solid ${(STATUS_META[activeCandidate.status] || STATUS_META.pending).color}`,
                    borderRadius: '8px',
                    padding: '0.95rem 1.1rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.4rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        Latest Note
                      </span>
                      {activeCandidate.reviewedBy && (
                        <span style={{ fontSize: '0.78rem', color: '#e4e4e7', fontWeight: 600 }}>
                          {activeCandidate.reviewedBy}
                        </span>
                      )}
                    </div>
                    {activeCandidate.updatedAt && (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {formatDateTime(activeCandidate.updatedAt)}
                      </span>
                    )}
                  </div>
                  <div style={{ color: '#fafafa', fontSize: '0.94rem', lineHeight: 1.55 }}>
                    {activeCandidate.note}
                  </div>
                </div>
              )}

              {/* Email Delivery Log & Manual Trigger in Candidate Modal */}
              {Array.isArray(activeCandidate.emailLogs) && activeCandidate.emailLogs.length > 0 && (
                <div style={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '6px', padding: '0.65rem 0.85rem', marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                    Emails Dispatched ({activeCandidate.emailLogs.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    {activeCandidate.emailLogs.map((log, i) => (
                      <div key={i} style={{ fontSize: '0.78rem', color: '#d4d4d8', display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                        <span style={{ color: EMAIL_TYPE_META[log.emailType]?.color || '#e4e4e7', fontWeight: 500 }}>
                          {EMAIL_TYPE_META[log.emailType]?.label || log.emailType}
                          {log.includeNote ? ' (with note)' : ''}
                        </span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                          {log.sentAt ? formatDateTime(log.sentAt) : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {canApproveFinal && ['shortlist_confirmed', 'selected', 'not_shortlisted', 'not_selected'].includes(activeCandidate.status) && (
                <div style={{ marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() =>
                      openSendEmailModal({
                        emailType: activeCandidate.status === 'shortlist_confirmed' ? 'interview_invite' : activeCandidate.status,
                        targets: [activeCandidate]
                      })
                    }
                    className="manage-act-btn is-approve-white is-lg"
                  >
                    &#9993; {activeCandidate.status === 'shortlist_confirmed'
                      ? 'Send Interview Details Email'
                      : `Send ${EMAIL_TYPE_META[activeCandidate.status]?.label || 'Email'}`}
                  </button>
                  {activeCandidate.status === 'shortlist_confirmed' && (
                    <button
                      type="button"
                      onClick={() =>
                        openSendEmailModal({
                          emailType: 'shortlist_confirmed',
                          targets: [activeCandidate]
                        })
                      }
                      className="manage-act-btn is-lg"
                    >
                      Resend Shortlisted Email
                    </button>
                  )}
                </div>
              )}

              {/* All Tally Responses */}
              <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.55rem', textTransform: 'uppercase' }}>
                Responses
              </div>
              <div className="manage-answers-list" style={{ marginBottom: '1.35rem' }}>
                {activeCandidate.answers.map((ans) => (
                  <div key={ans.questionId} className="manage-answer-item">
                    <div className="manage-answer-q">{ans.title}</div>
                    <div className="manage-answer-a">
                      {!ans.value ? (
                        <span style={{ color: 'var(--text-dim)' }}>No response</span>
                      ) : isUrl(ans.value) ? (
                        <a
                          href={ans.value.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'var(--accent-ice)', textDecoration: 'underline', wordBreak: 'break-all' }}
                        >
                          {ans.value.trim()}
                        </a>
                      ) : (
                        ans.value
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Reviewer Note & Decision Buttons at Bottom */}
              <div style={{ paddingTop: '1.1rem', borderTop: '1px solid #27272a' }}>
                {role === 'hiring_team' && activeCandidate.status !== 'pending' ? (
                  <div style={{ fontSize: '0.84rem', color: '#a1a1aa', background: '#18181b', border: '1px solid #27272a', borderRadius: '6px', padding: '0.75rem 0.9rem' }}>
                    Already marked as <strong style={{ color: (STATUS_META[activeCandidate.status] || STATUS_META.pending).color }}>{STATUS_META[activeCandidate.status]?.label || activeCandidate.status}</strong>.
                  </div>
                ) : role === 'admin' && activeCandidate.status === 'pending' ? (
                  <div style={{ fontSize: '0.84rem', color: '#a1a1aa', background: '#18181b', border: '1px solid #27272a', borderRadius: '6px', padding: '0.75rem 0.9rem' }}>
                    This application is still <strong>Pending</strong> to review by Hiring team.
                  </div>
                ) : role === 'admin' && ['selected', 'not_selected', 'not_shortlisted'].includes(activeCandidate.status) ? (
                  <div style={{ fontSize: '0.84rem', color: '#a1a1aa', background: '#18181b', border: '1px solid #27272a', borderRadius: '6px', padding: '0.75rem 0.9rem' }}>
                    Already marked as <strong style={{ color: (STATUS_META[activeCandidate.status] || STATUS_META.pending).color }}>{STATUS_META[activeCandidate.status]?.label || activeCandidate.status}</strong>.
                  </div>
                ) : role === 'admin' && activeCandidate.status === 'shortlist_confirmed' && statusFilter !== 'shortlist_confirmed' ? (
                  <div style={{ fontSize: '0.84rem', color: '#a1a1aa', background: '#18181b', border: '1px solid #27272a', borderRadius: '6px', padding: '0.75rem 0.9rem' }}>
                    Approved for <strong style={{ color: STATUS_META.shortlist_confirmed.color }}>Interview</strong>. Open from the <strong>Interview</strong> tab to Select or Reject.
                  </div>
                ) : selectionLocked && activeCandidate.status === 'shortlist_confirmed' ? (
                  <div style={{ fontSize: '0.84rem', color: '#fbbf24', background: '#18181b', border: '1px solid #27272a', borderRadius: '6px', padding: '0.75rem 0.9rem' }}>
                    Interview selection &amp; rejection unlocks on <strong>{formatDateTime(cohortConfig.selectionUnlockAt)}</strong>.
                  </div>
                ) : activeCandidate.status === 'shortlist_confirmed' && !activeCandidate.attendance?.present ? (
                  <div style={{ fontSize: '0.84rem', color: '#e4e4e7', background: '#18181b', border: '1px solid #27272a', borderRadius: '6px', padding: '0.75rem 0.9rem', display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>
                      Candidate must be marked <strong style={{ color: '#34d399' }}>Present</strong> via Attendance QR Check-In before Selection or Rejection.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCandidate(null);
                        setStatusFilter('attendance');
                      }}
                      className="manage-act-btn is-approve-white is-lg"
                    >
                      Open QR Attendance
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{ marginBottom: '1rem' }}>
                      <label htmlFor="reviewer-note" style={{ display: 'block', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                        {role === 'hiring_team' || ['shortlist_confirmed', 'selected', 'not_selected'].includes(activeCandidate.status)
                          ? <>Decision Note <span style={{ color: '#f43f5e' }}>* (Required)</span></>
                          : 'Decision Note (Optional for Shortlist Approval)'}
                      </label>
                      <input
                        ref={noteInputRef}
                        id="reviewer-note"
                        type="text"
                        value={noteDraft}
                        onChange={(e) => {
                          setNoteDraft(e.target.value);
                          if (noteError) setNoteError('');
                        }}
                        placeholder={
                          role === 'hiring_team' || ['shortlist_confirmed', 'selected', 'not_selected'].includes(activeCandidate.status)
                            ? 'Enter your note before clicking a decision...'
                            : 'Optional note (goes with your decision)...'
                        }
                        className="manage-input"
                        style={{ width: '100%', borderColor: noteError ? '#f43f5e' : undefined }}
                      />
                      {noteError && (
                        <div style={{ color: '#fda4af', fontSize: '0.78rem', marginTop: '0.35rem' }}>
                          {noteError}
                        </div>
                      )}
                    </div>

                    {/* Status Controls (Role & Stage Specific) */}
                    <div>
                      <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                        {role === 'hiring_team'
                          ? 'Stage 1: Decision (Shortlist or Not Shortlisted)'
                          : role === 'admin' && activeCandidate.status === 'shortlisted'
                            ? 'Stage 2: Shortlist Confirmation (Approve for Interview or Reject)'
                            : 'Stage 3: Interview Decision (Select or Reject)'}
                      </div>
                      {selectionLocked && ['shortlist_confirmed', 'selected', 'not_selected'].includes(activeCandidate.status) && (
                        <div style={{ fontSize: '0.78rem', color: '#fbbf24', marginBottom: '0.55rem' }}>
                          Interview selection &amp; rejection unlocks on {formatDateTime(cohortConfig.selectionUnlockAt)}.
                        </div>
                      )}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                        {Object.entries(STATUS_META)
                          .filter(([key]) => {
                            if (activeCandidate.status === 'pending') {
                              return role === 'hiring_team' || isSuperadmin
                                ? ['shortlisted', 'not_shortlisted'].includes(key)
                                : false;
                            }
                            if (activeCandidate.status === 'shortlisted') {
                              return canApproveFinal ? ['shortlist_confirmed', 'not_shortlisted'].includes(key) : false;
                            }
                            if (activeCandidate.status === 'shortlist_confirmed') {
                              return canApproveFinal && !selectionLocked ? ['selected', 'not_selected'].includes(key) : false;
                            }
                            if (['selected', 'not_selected'].includes(activeCandidate.status)) {
                              return isSuperadmin ? ['selected', 'not_selected'].includes(key) : false;
                            }
                            if (activeCandidate.status === 'not_shortlisted') {
                              return isSuperadmin ? ['shortlisted'].includes(key) : false;
                            }
                            return false;
                          })
                          .map(([key, meta]) => {
                            const active = activeCandidate.status === key;
                            const disabled = updatingId === activeCandidate.id;
                            const isPositive = ['shortlisted', 'shortlist_confirmed', 'selected'].includes(key);
                            const isReject = ['not_shortlisted', 'not_selected'].includes(key);
                            const buttonLabel =
                              canApproveFinal && activeCandidate.status === 'shortlisted'
                                ? key === 'shortlist_confirmed'
                                  ? 'Approve for Interview'
                                  : 'Reject'
                                : meta.label;
                            return (
                              <button
                                key={key}
                                type="button"
                                disabled={disabled}
                                onClick={() => {
                                  if (isNoteMandatory(key) && !noteDraft.trim()) {
                                    requestQuickDecision({
                                      mode: 'single',
                                      submissionId: activeCandidate.id,
                                      name: activeCandidate.summary.name,
                                      targetStatus: key
                                    });
                                    return;
                                  }
                                  handleStatusChange(
                                    activeCandidate.id,
                                    key,
                                    noteDraft,
                                    key === 'not_shortlisted' ? drawerIncludeNote : false
                                  );
                                }}
                                className="manage-decision-btn"
                                style={{
                                  color: isPositive ? '#09090b' : isReject ? '#fafafa' : '#a1a1aa',
                                  background: isPositive ? '#ffffff' : isReject ? '#09090b' : '#18181b',
                                  borderColor: isPositive ? '#ffffff' : isReject ? '#3f3f46' : '#27272a',
                                  fontWeight: 600,
                                  padding: '0.52rem 1.05rem',
                                  boxShadow: active ? '0 0 0 2px #71717a' : 'none',
                                  opacity: disabled ? 0.45 : 1
                                }}
                              >
                                {buttonLabel}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Superadmin Team & Permissions Modal */}
      {teamOpen && isSuperadmin &&
        ReactDOM.createPortal(
          <div className="manage-modal-backdrop" onClick={() => setTeamOpen(false)}>
            <div
              className="dash-card manage-modal-card"
              style={{ maxWidth: '760px' }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Team and Permissions"
            >
              <div className="manage-modal-header">
                <div>
                  <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    SUPERADMIN ACCESS CONTROL
                  </div>
                  <h2 className="dash-modal-title">
                    Team &amp; Permissions
                  </h2>
                </div>
                <button type="button" onClick={() => setTeamOpen(false)} className="manage-btn">
                  Close
                </button>
              </div>

              {/* Create / Edit Staff Form */}
              <form
                onSubmit={handleSaveStaff}
                style={{
                  background: 'rgba(15, 23, 42, 0.5)',
                  border: '1px solid rgba(186, 230, 253, 0.1)',
                  borderRadius: '8px',
                  padding: '1rem',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.8rem'
                }}
              >
                <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-ice)', textTransform: 'uppercase' }}>
                  {editingStaff ? `Editing Staff: ${editingStaff.userId}` : 'Add Staff Member or Approving Admin'}
                </div>

                <div className="manage-staff-form-grid">
                  <div>
                    <label style={{ display: 'block', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                      User ID (login ID)
                    </label>
                    <input
                      type="text"
                      value={newUserId}
                      disabled={Boolean(editingStaff)}
                      onChange={(e) => setNewUserId(e.target.value)}
                      placeholder="e.g. lead.ai or approver1"
                      className="manage-input"
                      style={{ width: '100%' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={newDisplayName}
                      onChange={(e) => setNewDisplayName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="manage-input"
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                      {editingStaff ? 'New Password (optional)' : 'Password'}
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={editingStaff ? 'Leave blank to keep' : 'Min 4 characters'}
                      className="manage-input"
                      style={{ width: '100%' }}
                      required={!editingStaff}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                      Role
                    </label>
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value)}
                      className="manage-select"
                      style={{ width: '100%' }}
                    >
                      <option value="hiring_team">Hiring Team (Shortlist only)</option>
                      <option value="admin">Admin (Approve &amp; Select)</option>
                    </select>
                  </div>
                </div>

                {newRole === 'hiring_team' && (
                  <div style={{ paddingTop: '0.35rem' }}>
                    <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                      Shortlist Permission Scope
                    </div>
                    <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', marginBottom: '0.55rem' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="scopeType"
                          checked={newScopeType === 'all'}
                          onChange={() => setNewScopeType('all')}
                        />
                        <span>All Candidates</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="scopeType"
                          checked={newScopeType === 'domains'}
                          onChange={() => setNewScopeType('domains')}
                        />
                        <span>Specific Domains / Tracks / Keywords</span>
                      </label>
                    </div>

                    {newScopeType === 'domains' && (
                      <div>
                        {primaryBreakdown && primaryBreakdown.items.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.5rem' }}>
                            {primaryBreakdown.items.map((item) => {
                              const selected = newAllowedDomains
                                .split(',')
                                .map((s) => s.trim().toLowerCase())
                                .includes(item.label.toLowerCase());
                              return (
                                <button
                                  key={item.label}
                                  type="button"
                                  onClick={() => toggleDomainChip(item.label)}
                                  className={`manage-tab-btn ${selected ? 'is-active' : ''}`}
                                >
                                  {selected ? '✓ ' : '+ '}
                                  {item.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <input
                          type="text"
                          value={newAllowedDomains}
                          onChange={(e) => setNewAllowedDomains(e.target.value)}
                          placeholder="Comma-separated domains/tracks (e.g. AI & ML, Fullstack)"
                          className="manage-input"
                          style={{ width: '100%' }}
                        />
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button type="submit" disabled={savingStaff} className="manage-btn-primary">
                    {savingStaff ? 'Saving...' : editingStaff ? 'Update Staff' : 'Create Account'}
                  </button>
                  {editingStaff && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingStaff(null);
                        setNewUserId('');
                        setNewDisplayName('');
                        setNewPassword('');
                        setNewRole('hiring_team');
                        setNewScopeType('all');
                        setNewAllowedDomains('');
                      }}
                      className="manage-btn"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>

              {/* Staff List */}
              <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.55rem', textTransform: 'uppercase' }}>
                Configured Accounts ({staffList.length})
              </div>
              {staffLoading ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem 0' }}>Loading staff accounts...</div>
              ) : staffList.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem 0' }}>
                  No staff accounts created yet. Add a Hiring Team member or Approving Admin above.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {staffList.map((s) => (
                    <div
                      key={s.userId}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                        background: 'rgba(15, 23, 42, 0.55)',
                        border: '1px solid rgba(186, 230, 253, 0.08)',
                        borderRadius: '6px',
                        padding: '0.7rem 0.9rem'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{s.displayName}</strong>
                          <span className="manage-meta-tag" style={{ fontFamily: 'var(--font-mono)' }}>{s.userId}</span>
                          <span className={`manage-meta-tag ${s.role === 'admin' ? 'is-ok' : ''}`}>
                            {ROLE_LABELS[s.role] || s.role}
                          </span>
                          {!s.active && <span className="manage-meta-tag is-warn">Disabled</span>}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                          {s.role === 'admin'
                            ? 'Can view all & approve final selections'
                            : s.scopeType === 'domains'
                              ? `Can shortlist: ${(s.allowedDomains || []).join(', ') || 'None'}`
                              : 'Can shortlist: All candidates'}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => handleEditStaffRow(s)} className="manage-act-btn">
                          Edit
                        </button>
                        <button type="button" onClick={() => handleToggleStaffActive(s)} className="manage-act-btn">
                          {s.active ? 'Disable' : 'Enable'}
                        </button>
                        <button type="button" onClick={() => handleDeleteStaff(s.userId)} className="manage-act-btn is-not-select">
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* Cohort Settings & DB Modal (Superadmin only) */}
      {settingsOpen && isSuperadmin &&
        ReactDOM.createPortal(
          <div className="manage-modal-backdrop" onClick={() => setSettingsOpen(false)}>
            <div
              className="dash-card manage-modal-card"
              style={{ maxWidth: '520px' }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Cohort Settings"
            >
              <div className="manage-modal-header">
                <div>
                  <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    PORTAL CONFIGURATION
                  </div>
                  <h2 className="dash-modal-title">
                    Cohort &amp; Database Settings
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="manage-btn"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleSaveCohortSettings} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
                <div>
                  <label htmlFor="cfg-cohort-name" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                    Cohort / Hiring Name (e.g. Winter 2K27, Fall 2K27)
                  </label>
                  <input
                    id="cfg-cohort-name"
                    type="text"
                    value={cfgName}
                    onChange={(e) => setCfgName(e.target.value)}
                    className="manage-input"
                    style={{ width: '100%' }}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="cfg-tally-id" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                    Tally Form ID (from tally.so/embed/&lt;ID&gt;)
                  </label>
                  <input
                    id="cfg-tally-id"
                    type="text"
                    value={cfgFormId}
                    onChange={(e) => setCfgFormId(e.target.value)}
                    className="manage-input"
                    style={{ width: '100%', fontFamily: 'var(--font-mono)' }}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="cfg-start-at" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                    Application Start Date &amp; Time in IST (optional — shows &ldquo;Not Open Yet&rdquo; until then)
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      id="cfg-start-at"
                      type="datetime-local"
                      value={cfgStartAt}
                      onChange={(e) => setCfgStartAt(e.target.value)}
                      className="manage-input"
                      style={{ flex: 1 }}
                    />
                    {cfgStartAt && (
                      <button type="button" onClick={() => setCfgStartAt('')} className="manage-btn">
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="cfg-end-at" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                    Application Close Date &amp; Time in IST (optional — auto-closes portal then)
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      id="cfg-end-at"
                      type="datetime-local"
                      value={cfgEndAt}
                      onChange={(e) => setCfgEndAt(e.target.value)}
                      className="manage-input"
                      style={{ flex: 1 }}
                    />
                    {cfgEndAt && (
                      <button type="button" onClick={() => setCfgEndAt('')} className="manage-btn">
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="cfg-unlock-at" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                    Interview Date &amp; Time in IST (optional &mdash; unlocks Select / Reject on Interview)
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      id="cfg-unlock-at"
                      type="datetime-local"
                      value={cfgUnlockAt}
                      onChange={(e) => setCfgUnlockAt(e.target.value)}
                      className="manage-input"
                      style={{ flex: 1 }}
                    />
                    {cfgUnlockAt && (
                      <button type="button" onClick={() => setCfgUnlockAt('')} className="manage-btn">
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.55rem', padding: '0.65rem 0.85rem', background: '#18181b', border: '1px solid #27272a', borderRadius: '6px' }}>
                  <span style={{ fontSize: '0.82rem', color: cfgOpen ? '#34d399' : '#fda4af', fontFamily: 'var(--font-mono)' }}>
                    Portal Status: {cfgOpen ? 'OPEN' : 'CLOSED IMMEDIATELY'}
                  </span>
                  {cfgOpen ? (
                    <button
                      type="button"
                      disabled={savingCfg}
                      onClick={() => handleToggleImmediateClose(false)}
                      className="manage-act-btn is-reject-black"
                      style={{ borderColor: '#f43f5e', color: '#fda4af' }}
                    >
                      Close Immediately
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={savingCfg}
                      onClick={() => handleToggleImmediateClose(true)}
                      className="manage-act-btn is-approve-white"
                    >
                      Reopen Portal
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                  <button type="submit" disabled={savingCfg} className="manage-btn-primary">
                    {savingCfg ? 'Saving...' : 'Save Settings'}
                  </button>
                  <button type="button" disabled={savingCfg} onClick={handleResetCohortToEnv} className="manage-btn">
                    Reset to Env Defaults
                  </button>
                </div>
              </form>

              <div style={{ marginTop: '1.35rem', paddingTop: '1.1rem', borderTop: '1px solid rgba(186, 230, 253, 0.1)' }}>
                <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.45rem', textTransform: 'uppercase' }}>
                  MongoDB Connection &amp; Cache
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.7rem' }}>
                  {dbInfo ? (
                    dbInfo.connected ? (
                      <span>Connected to <strong style={{ color: '#34d399' }}>{dbInfo.dbName || 'MongoDB'}</strong> ({dbInfo.host})</span>
                    ) : dbInfo.configured ? (
                      <span style={{ color: '#fda4af' }}>Configured but disconnected: {dbInfo.error || 'Unknown error'}</span>
                    ) : (
                      <span>MONGODB_URI not set (using temporary storage)</span>
                    )
                  ) : (
                    <span>Storage mode: {storageMode || 'checking...'}</span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={resettingDb}
                  onClick={handleResetDbCache}
                  className="manage-btn"
                >
                  {resettingDb ? 'Reconnecting...' : 'Reconnect DB & Clear Cache'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Mandatory Note Confirmation Modal for Quick / Bulk Decisions */}
      {pendingDecision &&
        ReactDOM.createPortal(
          <div className="manage-modal-backdrop" onClick={() => setPendingDecision(null)}>
            <div
              className="dash-card manage-modal-card"
              style={{ maxWidth: '460px' }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Confirm Decision"
            >
              <div className="manage-modal-header">
                <div>
                  <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    {isNoteMandatory(pendingDecision.targetStatus) ? 'MANDATORY REVIEW NOTE' : 'CONFIRM DECISION (NOTE OPTIONAL)'}
                  </div>
                  <h2 className="dash-modal-title">
                    {STATUS_META[pendingDecision.targetStatus]?.label || pendingDecision.targetStatus}
                  </h2>
                </div>
                <button type="button" onClick={() => setPendingDecision(null)} className="manage-btn">
                  Cancel
                </button>
              </div>

              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '0.85rem' }}>
                {pendingDecision.mode === 'bulk'
                  ? `Applying to ${selectedIds.size} selected candidate(s).`
                  : `Candidate: ${pendingDecision.name || pendingDecision.submissionId}`}
              </p>

              <form onSubmit={submitPendingDecision} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div>
                  <label htmlFor="quick-decision-note" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                    {isNoteMandatory(pendingDecision.targetStatus)
                      ? <>Reason / Evaluation Note <span style={{ color: '#f43f5e' }}>*</span></>
                      : 'Note (Optional)'}
                  </label>
                  <textarea
                    id="quick-decision-note"
                    rows={3}
                    value={decisionNoteInput}
                    onChange={(e) => {
                      setDecisionNoteInput(e.target.value);
                      if (decisionNoteError) setDecisionNoteError('');
                    }}
                    placeholder={
                      isNoteMandatory(pendingDecision.targetStatus)
                        ? 'Enter mandatory note for the audit trail...'
                        : 'Optional note (leave blank to proceed directly)...'
                    }
                    className="manage-input"
                    style={{ width: '100%', resize: 'vertical' }}
                    autoFocus
                  />
                </div>

                {decisionNoteError && (
                  <div className="manage-alert-error">{decisionNoteError}</div>
                )}

                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setPendingDecision(null)} className="manage-btn">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={bulkBusy || Boolean(updatingId)}
                    className="manage-btn-primary"
                  >
                    {bulkBusy || updatingId ? 'Saving...' : 'Confirm Decision'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Email Dispatch & Interview Schedule Modal (Admin & Superadmin) */}
      {emailModal &&
        canApproveFinal &&
        ReactDOM.createPortal(
          <div className="manage-modal-backdrop" onClick={() => setEmailModal(null)}>
            <div
              className="dash-card manage-modal-card"
              style={{ maxWidth: '540px' }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Email Configuration & Dispatch"
            >
              <div className="manage-modal-header">
                <div>
                  <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    {emailModal.mode === 'config_only'
                      ? 'INTERVIEW SCHEDULE SETTINGS'
                      : `SEND ${(EMAIL_TYPE_META[emailModal.emailType]?.label || 'EMAIL').toUpperCase()}`}
                  </div>
                  <h2 className="dash-modal-title">
                    {emailModal.mode === 'config_only'
                      ? 'Configure Interview Details'
                      : emailModal.targets.length === 1
                        ? emailModal.targets[0].summary?.name || 'Send Email'
                        : `Send to ${emailModal.targets.length} Candidates`}
                  </h2>
                </div>
                <button type="button" onClick={() => setEmailModal(null)} className="manage-btn">
                  Cancel
                </button>
              </div>

              <form onSubmit={handleSubmitEmailModal} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {emailModal.mode === 'send' && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', background: '#18181b', border: '1px solid #27272a', borderRadius: '6px', padding: '0.65rem 0.85rem' }}>
                    {emailModal.targets.length === 1 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                        <div>
                          <strong>Recipient:</strong> {emailModal.targets[0].summary?.name || 'Candidate'}
                        </div>
                        <div>
                          <label htmlFor="single-recipient-email" style={{ display: 'block', fontSize: '0.7rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                            Recipient Email Address
                          </label>
                          <input
                            id="single-recipient-email"
                            type="email"
                            value={singleEmailInput}
                            onChange={(e) => setSingleEmailInput(e.target.value)}
                            placeholder="candidate@example.com"
                            className="manage-input"
                            style={{ width: '100%' }}
                            required
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        <strong>Recipients:</strong> {emailModal.targets.length} selected candidates
                        {emailModal.targets.filter((t) => !t.summary?.email).length > 0 && (
                          <span style={{ display: 'block', color: '#fbbf24', marginTop: '0.2rem' }}>
                            {emailModal.targets.filter((t) => !t.summary?.email).length} candidate(s) missing an email address and will be skipped.
                          </span>
                        )}
                      </>
                    )}
                    {emailModal.targets.some((t) => hasSentEmail(t, emailModal.emailType)) && (
                      <div style={{ color: '#fbbf24', fontSize: '0.76rem', marginTop: '0.3rem' }}>
                        Note: {emailModal.targets.filter((t) => hasSentEmail(t, emailModal.emailType)).length} selected candidate(s) already received this email. Confirming will resend.
                      </div>
                    )}
                  </div>
                )}

                {(emailModal.mode === 'config_only' || emailModal.emailType === 'interview_invite' || emailModal.emailType === 'interview_qr_pass' || emailModal.emailType === 'whatsapp_invite') && (
                  <>
                    {emailModal.emailType !== 'whatsapp_invite' && (
                      <>
                        <div>
                          <label htmlFor="iv-date" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                            Interview Date
                          </label>
                          <input
                            id="iv-date"
                            type="text"
                            value={ivDate}
                            onChange={(e) => setIvDate(e.target.value)}
                            placeholder="e.g. Saturday, Dec 20, 2026"
                            className="manage-input"
                            style={{ width: '100%' }}
                            required={emailModal.emailType === 'interview_invite'}
                          />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                          <div>
                            <label htmlFor="iv-time" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                              Time Slot
                            </label>
                            <input
                              id="iv-time"
                              type="text"
                              value={ivTime}
                              onChange={(e) => setIvTime(e.target.value)}
                              placeholder="e.g. 10:30 AM IST onwards"
                              className="manage-input"
                              style={{ width: '100%' }}
                              required={emailModal.emailType === 'interview_invite'}
                            />
                          </div>
                          <div>
                            <label htmlFor="iv-venue" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                              Venue / Mode
                            </label>
                            <input
                              id="iv-venue"
                              type="text"
                              value={ivVenue}
                              onChange={(e) => setIvVenue(e.target.value)}
                              placeholder="e.g. CSE Lab 2, JMIT Radaur"
                              className="manage-input"
                              style={{ width: '100%' }}
                              required={emailModal.emailType === 'interview_invite'}
                            />
                          </div>
                        </div>
                      </>
                    )}
                    <div>
                      <label htmlFor="iv-custom" style={{ display: 'block', fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                        {emailModal.emailType === 'whatsapp_invite'
                          ? 'WhatsApp Group Link & Message'
                          : 'Custom Message (Optional — e.g. WhatsApp Group link & instructions)'}
                      </label>
                      <textarea
                        id="iv-custom"
                        rows={3}
                        value={ivCustomMsg}
                        onChange={(e) => setIvCustomMsg(e.target.value)}
                        placeholder="e.g. Please join the shortlisted candidates WhatsApp group for live slot updates: https://chat.whatsapp.com/..."
                        className="manage-input"
                        style={{ width: '100%', resize: 'vertical' }}
                        required={emailModal.emailType === 'whatsapp_invite'}
                      />
                    </div>
                    {emailModal.mode === 'send' && (
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#d4d4d8', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={ivSaveDefaults}
                          onChange={(e) => setIvSaveDefaults(e.target.checked)}
                        />
                        Save these interview details &amp; message as dashboard defaults
                      </label>
                    )}
                  </>
                )}

                {emailModal.mode === 'send' && ['not_shortlisted', 'not_selected'].includes(emailModal.emailType) && (
                  <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '6px', padding: '0.7rem 0.85rem' }}>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem', fontSize: '0.82rem', color: '#fafafa', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={emailIncludeNote}
                        onChange={(e) => setEmailIncludeNote(e.target.checked)}
                        style={{ marginTop: '2px' }}
                      />
                      <span>
                        Include evaluation note recorded by reviewer in the email
                        <span style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                          Reviewer name is never shared. Candidates with empty notes will receive the standard message.
                        </span>
                      </span>
                    </label>
                    {emailIncludeNote && emailModal.targets.length === 1 && (
                      <div style={{ marginTop: '0.55rem', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: '0.78rem', color: '#fca5a5' }}>
                        <strong>Preview note:</strong> {emailModal.targets[0].note || '(No note recorded for this candidate)'}
                      </div>
                    )}
                  </div>
                )}

                {emailModal.mode === 'send' && emailModal.emailType === 'selected' && (
                  <div style={{ fontSize: '0.82rem', color: '#a7f3d0', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '6px', padding: '0.65rem 0.85rem' }}>
                    Sends the modernized CodeLABS Selection congratulations email to the selected recipient(s).
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                  <button type="button" onClick={() => setEmailModal(null)} className="manage-btn">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sendingEmail}
                    className="manage-btn-primary"
                  >
                    {sendingEmail
                      ? 'Sending...'
                      : emailModal.mode === 'config_only'
                        ? 'Save Interview Details'
                        : `Send Email${emailModal.targets.length > 1 ? `s (${emailModal.targets.length})` : ''}`}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </main>
  );
}
