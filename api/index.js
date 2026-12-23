const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const dotenv = require('dotenv');
const {
  parseIstDate,
  normalizeIstIso,
  formatIstDateTime,
  getIstDateKey
} = require('./istTime');
const {
  ALLOWED_STATUSES,
  getAllStatuses,
  getCandidateReview,
  setCandidateStatus,
  recordCandidateEmailLog,
  markCandidateAttendance,
  getLegacyCandidates,
  importLegacyCandidates,
  getActiveCohortConfig,
  saveActiveCohortConfig,
  saveInterviewDefaults,
  resetCohortConfigToEnv,
  getDbDiagnostics,
  resetDbCache,
  listStaffUsers,
  getStaffUser,
  authenticateStaffUser,
  createStaffUser,
  updateStaffUser,
  deleteStaffUser
} = require('./statusStore');
const { sendHiringEmail, sendHiringEmailBatch, getResendConfig } = require('./hiringEmail');

dotenv.config();

const app = express();
const DEFAULT_FORM_ID = 'e5aP7o';
const DEFAULT_COHORT_NAME = 'Winter 2K27';
const LEGACY_FALL_2026_FORM_ID = 'fall-2k26-phase2';
const LEGACY_FALL_2026_COHORT_NAME = 'Fall 2K26';
const TALLY_API_BASE = 'https://api.tally.so';

const LEGACY_QUESTIONS = [
  { id: 'legacy_name', title: 'Full Name', type: 'INPUT_TEXT' },
  { id: 'legacy_roll', title: 'Roll No.', type: 'INPUT_TEXT' },
  { id: 'legacy_phone', title: 'Phone Number', type: 'INPUT_PHONE_NUMBER' },
  { id: 'legacy_email', title: 'Institute Email ID', type: 'INPUT_EMAIL' },
  { id: 'legacy_year', title: 'Year', type: 'DROPDOWN' },
  { id: 'legacy_domain', title: 'Which domain do you want to choose as your primary focus?', type: 'DROPDOWN' }
];

app.use(
  cors({
    origin: (origin, callback) => callback(null, true),
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-management-key']
  })
);
app.use(express.json({ limit: '2mb' }));

function cleanEnv(val) {
  return (val || '').trim().replace(/^["']|["']$/g, '');
}

function getEnvCohortDefaults() {
  const cohortName = cleanEnv(process.env.COHORT_NAME) || DEFAULT_COHORT_NAME;
  const tallyFormId = cleanEnv(process.env.TALLY_FORM_ID) || DEFAULT_FORM_ID;
  const intakesRaw = cleanEnv(process.env.INTAKES_OPEN);
  const intakesOpen = intakesRaw ? intakesRaw.toLowerCase() !== 'false' : true;
  const intakeStartAt = normalizeIstIso(cleanEnv(process.env.INTAKE_START_AT)) || '';
  const intakeEndAt = normalizeIstIso(cleanEnv(process.env.INTAKE_END_AT)) || '';
  const selectionUnlockAt = normalizeIstIso(cleanEnv(process.env.SELECTION_UNLOCK_AT)) || '';
  return { cohortName, tallyFormId, intakesOpen, intakeStartAt, intakeEndAt, selectionUnlockAt };
}

function slugifyCohort(name) {
  return String(name || 'cohort')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function getConfiguredSecret() {
  return cleanEnv(process.env.MANAGEMENT_SECRET || process.env.ADMIN_SECRET_KEY);
}

function safeCompareSecret(provided, expected) {
  if (!provided || !expected) return false;
  const a = crypto.createHash('sha256').update(String(provided)).digest();
  const b = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(a, b);
}

function createSessionToken(userPayload) {
  const secret = getConfiguredSecret();
  const payload = {
    userId: userPayload.userId,
    displayName: userPayload.displayName,
    role: userPayload.role,
    exp: Date.now() + 24 * 60 * 60 * 1000
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null;
  const secret = getConfiguredSecret();
  if (!secret) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function requireAuth(req, res, next) {
  const expected = getConfiguredSecret();
  if (!expected) {
    return res.status(500).json({
      success: false,
      message: 'Server misconfiguration: MANAGEMENT_SECRET environment variable is not set.'
    });
  }

  const provided =
    req.headers['x-management-key'] ||
    (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim() ||
    '';

  if (!provided) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }

  // Backward-compatible direct superadmin secret check
  if (safeCompareSecret(provided, expected)) {
    req.user = {
      userId: 'admin',
      displayName: 'Superadmin',
      role: 'superadmin',
      scopeType: 'all',
      allowedDomains: []
    };
    return next();
  }

  const parsed = verifySessionToken(provided);
  if (!parsed) {
    return res.status(401).json({ success: false, message: 'Session expired or invalid.' });
  }

  if (parsed.role === 'superadmin') {
    req.user = {
      userId: 'admin',
      displayName: 'Superadmin',
      role: 'superadmin',
      scopeType: 'all',
      allowedDomains: []
    };
    return next();
  }

  // Fetch fresh staff permissions from MongoDB so updates by superadmin apply immediately
  const staff = await getStaffUser(parsed.userId);
  if (!staff || !staff.active) {
    return res.status(401).json({ success: false, message: 'Staff account is disabled or removed.' });
  }

  req.user = staff;
  return next();
}

function requireSuperadmin(req, res, next) {
  if (!req.user || req.user.role !== 'superadmin') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: Superadmin access required.'
    });
  }
  return next();
}

function matchesUserScope(sub, user) {
  if (!user || user.role === 'superadmin' || user.role === 'admin' || user.scopeType !== 'domains') {
    return true;
  }
  const allowed = (user.allowedDomains || []).map((d) => d.toLowerCase().trim()).filter(Boolean);
  if (allowed.length === 0) return false;
  const haystacks = [
    sub.summary?.domain || '',
    ...sub.answers.map((a) => a.value || '')
  ].map((s) => s.toLowerCase());
  return allowed.some((dom) => haystacks.some((h) => h.includes(dom)));
}

const HIRING_TEAM_ALLOWED_STATUSES = new Set(['shortlisted', 'not_shortlisted']);
const ADMIN_ALLOWED_STATUSES = new Set([
  'shortlisted',
  'not_shortlisted',
  'shortlist_confirmed',
  'selected',
  'not_selected'
]);

function formatAnswerValue(raw, formatted) {
  if (formatted !== undefined && formatted !== null && formatted !== '') {
    if (Array.isArray(formatted)) {
      return formatted.map((v) => formatAnswerValue(v)).filter(Boolean).join(', ');
    }
    if (typeof formatted === 'object') {
      return formatted.url || formatted.name || JSON.stringify(formatted);
    }
    return String(formatted);
  }

  if (raw === undefined || raw === null) return '';
  if (Array.isArray(raw)) {
    return raw.map((v) => formatAnswerValue(v)).filter(Boolean).join(', ');
  }
  if (typeof raw === 'object') {
    return raw.url || raw.name || JSON.stringify(raw);
  }
  if (typeof raw === 'boolean') {
    return raw ? 'Yes' : 'No';
  }
  return String(raw);
}

async function fetchAllTallySubmissions(formIdOverride) {
  const activeConfig = await getActiveCohortConfig(getEnvCohortDefaults());
  const formId = cleanEnv(formIdOverride) || activeConfig.tallyFormId;

  if (formId === LEGACY_FALL_2026_FORM_ID) {
    const { candidates } = await getLegacyCandidates(formId);
    const submissions = candidates.map((c) => ({
      id: c.submissionId,
      respondentId: c.submissionId,
      isCompleted: true,
      submittedAt: null,
      responses: [
        { questionId: 'legacy_name', answer: c.name || '', formattedAnswer: c.name || '' },
        { questionId: 'legacy_roll', answer: c.rollNo || '', formattedAnswer: c.rollNo || '' },
        { questionId: 'legacy_phone', answer: c.phone || '', formattedAnswer: c.phone || '' },
        { questionId: 'legacy_email', answer: c.email || '', formattedAnswer: c.email || '' },
        { questionId: 'legacy_year', answer: c.year || '', formattedAnswer: c.year || '' },
        { questionId: 'legacy_domain', answer: c.domain || '', formattedAnswer: c.domain || '' }
      ]
    }));
    return {
      formId,
      activeConfig: {
        ...activeConfig,
        cohortName: LEGACY_FALL_2026_COHORT_NAME,
        tallyFormId: LEGACY_FALL_2026_FORM_ID,
        interviewDate: '11 January 2027',
        interviewTime: '2:30 PM IST'
      },
      questions: LEGACY_QUESTIONS,
      submissions
    };
  }

  const apiKey = cleanEnv(process.env.TALLY_API_KEY);
  if (!apiKey) {
    const err = new Error('Server misconfiguration: TALLY_API_KEY environment variable is not set.');
    err.statusCode = 500;
    throw err;
  }
  const allSubmissions = [];
  let questions = [];
  let page = 1;
  let hasMore = true;

  // Cap at 30 pages (up to 3,000 submissions)
  while (hasMore && page <= 30) {
    const url = `${TALLY_API_BASE}/forms/${encodeURIComponent(formId)}/submissions?page=${page}&limit=100`;
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      const err = new Error(`Tally API error (${response.status}): ${errBody || response.statusText}`);
      err.statusCode = response.status === 401 || response.status === 403 ? 502 : response.status;
      throw err;
    }

    const data = await response.json();
    if (page === 1) {
      questions = Array.isArray(data.questions) ? data.questions : [];
    }

    if (Array.isArray(data.submissions)) {
      allSubmissions.push(...data.submissions);
    }

    hasMore = Boolean(data.hasMore);
    page += 1;
  }

  return { formId, activeConfig, questions, submissions: allSubmissions };
}

function extractByExactTitle(answers, exactTitles) {
  const lowered = exactTitles.map((t) => t.toLowerCase());
  const match = answers.find((a) => a && a.value && lowered.includes(String(a.title || '').trim().toLowerCase()));
  return match ? String(match.value).trim() : '';
}

function extractHighlightField(answers, patterns) {
  for (const pat of patterns) {
    const match = answers.find((a) => pat.test(a.title) && a.value);
    if (match) return match.value;
  }
  return '';
}

function extractEmailField(answers) {
  const exact = extractByExactTitle(answers, ['Institute Email ID', 'Email', 'Email Address']);
  if (exact && /@/.test(exact)) return exact;
  const byTitle = extractHighlightField(answers, [/\bemail\b/i, /e-mail/i, /\bmail\b/i]);
  if (byTitle && /@/.test(byTitle)) return byTitle.trim();
  const byType = answers.find(
    (a) => (a.type === 'INPUT_EMAIL' || a.type === 'EMAIL') && a.value && /@/.test(a.value)
  );
  if (byType) return byType.value.trim();
  const byRegex = answers.find((a) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(a.value || '').trim()));
  if (byRegex) return String(byRegex.value).trim();
  return byTitle || '';
}

function extractPhoneField(answers) {
  const exact = extractByExactTitle(answers, ['Phone Number', 'Mobile Number', 'Phone', 'WhatsApp Number']);
  if (exact) return exact;
  const byTitle = extractHighlightField(answers, [/phone/i, /mobile/i, /whatsapp/i, /contact/i]);
  if (byTitle) return String(byTitle).trim();
  const byType = answers.find(
    (a) => (a.type === 'INPUT_PHONE_NUMBER' || a.type === 'PHONE_NUMBER') && a.value
  );
  return byType ? String(byType.value).trim() : '';
}

function extractDomainField(answers) {
  const exact = extractByExactTitle(answers, [
    'Which domain do you want to choose as your primary focus?',
    'Domain',
    'Primary Domain',
    'Domain Applied For'
  ]);
  if (exact) return exact;

  const isNonDomainQuestion = (title) => /experience|level|proficiency|familiarity|skill|rating|department/i.test(title || '');
  const candidates = answers.filter((a) => a && a.value && !isNonDomainQuestion(a.title));

  const priorityPatterns = [
    /which\s*domain/i,
    /primary\s*focus/i,
    /domain\s*(applied|choice|preference|selected|of\s*interest)/i,
    /\bdomain\b/i,
    /\btrack\b/i
  ];
  for (const pat of priorityPatterns) {
    const match = candidates.find((a) => pat.test(a.title));
    if (match) return String(match.value).trim();
  }
  return '';
}

function normalizeSubmissions(questions, rawSubmissions, statusMap) {
  const questionMap = new Map();
  const orderedQuestions = [];

  for (const q of questions) {
    if (!q || !q.id) continue;
    const cleanTitle = (q.title || 'Untitled Question').replace(/\s+/g, ' ').trim();
    const entry = {
      id: q.id,
      title: cleanTitle,
      type: q.type || 'TEXT'
    };
    questionMap.set(q.id, entry);
    orderedQuestions.push(entry);
  }

  const normalized = rawSubmissions.map((sub) => {
    const answers = [];
    const answerByQuestionId = new Map();

    for (const resp of sub.responses || []) {
      const qMeta = questionMap.get(resp.questionId);
      const title = qMeta ? qMeta.title : resp.questionId;
      const type = qMeta ? qMeta.type : 'TEXT';
      const value = formatAnswerValue(resp.answer, resp.formattedAnswer);

      if (answerByQuestionId.has(resp.questionId)) {
        const existing = answerByQuestionId.get(resp.questionId);
        if (value) {
          existing.value = existing.value ? `${existing.value}, ${value}` : value;
        }
      } else {
        const item = {
          questionId: resp.questionId,
          title,
          type,
          value
        };
        answerByQuestionId.set(resp.questionId, item);
        answers.push(item);
      }
    }

    const saved = statusMap[sub.id] || {};
    const status = ALLOWED_STATUSES.includes(saved.status) ? saved.status : 'pending';

    return {
      id: sub.id,
      respondentId: sub.respondentId || '',
      isCompleted: sub.isCompleted !== false,
      submittedAt: sub.submittedAt,
      status,
      note: saved.note || '',
      reviewedBy: saved.reviewedBy || '',
      history: Array.isArray(saved.history) ? saved.history : [],
      emailLogs: Array.isArray(saved.emailLogs) ? saved.emailLogs : [],
      attendance: saved.attendance || { present: false, markedAt: null, markedBy: '' },
      updatedAt: saved.updatedAt || null,
      summary: {
        name:
          extractByExactTitle(answers, ['Full Name', 'Name']) ||
          extractHighlightField(answers, [/\bfull\s*name\b/i, /\bname\b/i, /first\s*name/i]) ||
          'Unnamed Candidate',
        email: extractEmailField(answers),
        phone: extractPhoneField(answers),
        rollNo:
          extractByExactTitle(answers, ['Roll No.', 'Roll No', 'Roll Number']) ||
          extractHighlightField(answers, [/roll/i, /registration/i, /urn/i, /id\s*number/i]),
        domain: extractDomainField(answers),
        year:
          extractByExactTitle(answers, ['Year', 'Current Year']) ||
          extractHighlightField(answers, [/year/i, /semester/i, /batch/i])
      },
      answers
    };
  });

  normalized.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  return { orderedQuestions, normalized };
}

function normalizeClassSectionLabel(raw) {
  let clean = String(raw || '')
    .trim()
    .replace(/[-_./]+/g, ' ')
    .replace(/\s+/g, ' ')
    .toUpperCase();
  const compactMatch = clean.match(/^(CSE|IT|ECE|EE|ME|CE|AIML|AI|DS|BCA|MCA)([A-Z])$/);
  if (compactMatch) {
    clean = `${compactMatch[1]} ${compactMatch[2]}`;
  }
  return clean;
}

function normalizeAnalyticsLabel(questionTitle, raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/class|section/i.test(questionTitle || '')) {
    return normalizeClassSectionLabel(val);
  }
  if (/\bgender\b|\bsex\b/i.test(questionTitle || '')) {
    const lower = val.toLowerCase();
    if (lower === 'm' || lower === 'male') return 'Male';
    if (lower === 'f' || lower === 'female') return 'Female';
    return val.charAt(0).toUpperCase() + val.slice(1).toLowerCase();
  }
  return val;
}

function buildStats(orderedQuestions, submissions) {
  const byStatus = {
    pending: 0,
    shortlisted: 0,
    not_shortlisted: 0,
    shortlist_confirmed: 0,
    selected: 0,
    not_selected: 0
  };

  let completed = 0;
  let partial = 0;
  const dateCounts = new Map();
  const domainCounts = new Map();
  let domainResponses = 0;

  for (const sub of submissions) {
    byStatus[sub.status] = (byStatus[sub.status] || 0) + 1;
    if (sub.isCompleted) completed += 1;
    else partial += 1;

    if (sub.submittedAt) {
      const day = getIstDateKey(sub.submittedAt);
      if (day) dateCounts.set(day, (dateCounts.get(day) || 0) + 1);
    }

    const dom = String(sub.summary?.domain || '').trim();
    if (dom) {
      domainResponses += 1;
      domainCounts.set(dom, (domainCounts.get(dom) || 0) + 1);
    }
  }

  const byDate = Array.from(dateCounts.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date, count }));

  const byDomain = {
    totalResponses: domainResponses,
    items: Array.from(domainCounts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
  };

  const CHOICE_TYPES = new Set([
    'MULTIPLE_CHOICE',
    'DROPDOWN',
    'CHECKBOXES',
    'MULTI_SELECT',
    'LINEAR_SCALE',
    'RATING'
  ]);

  let byGender = null;
  const breakdowns = [];
  for (const q of orderedQuestions) {
    const counts = new Map();
    let answeredCount = 0;

    for (const sub of submissions) {
      const ans = sub.answers.find((a) => a.questionId === q.id);
      if (!ans || !ans.value) continue;
      answeredCount += 1;

      const parts =
        q.type === 'CHECKBOXES' || q.type === 'MULTI_SELECT'
          ? ans.value.split(',').map((s) => s.trim()).filter(Boolean)
          : [ans.value.trim()];

      for (const part of parts) {
        const normalizedLabel = normalizeAnalyticsLabel(q.title, part);
        if (!normalizedLabel) continue;
        counts.set(normalizedLabel, (counts.get(normalizedLabel) || 0) + 1);
      }
    }

    const isClassSection = /class|section/i.test(q.title || '');
    const isGender = /\bgender\b|\bsex\b/i.test(q.title || '');

    const isCategorical =
      !isClassSection &&
      !isGender &&
      (CHOICE_TYPES.has(q.type) ||
        (counts.size >= 2 &&
          counts.size <= 12 &&
          answeredCount >= 2 &&
          !/name|email|phone|roll|github|linkedin|link|url|why|sop|purpose/i.test(q.title)));

    if (isCategorical && counts.size > 0) {
      const sorted = Array.from(counts.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count);

      breakdowns.push({
        questionId: q.id,
        title: q.title,
        totalResponses: answeredCount,
        items: sorted
      });
    }
  }

  return {
    total: submissions.length,
    completed,
    partial,
    byStatus,
    byDate,
    byDomain,
    breakdowns
  };
}

function escapeCsvCell(val) {
  const str = val === undefined || val === null ? '' : String(val);
  return `"${str.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
}

// Minimal public health check (warms MongoDB connection without exposing internal details)
app.get('/api/health', async (req, res) => {
  const db = await getDbDiagnostics();
  const isHealthy = !db.configured || db.connected;
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded'
  });
});

// Public active cohort config for / and /manage
app.get('/api/config', async (req, res) => {
  try {
    const config = await getActiveCohortConfig(getEnvCohortDefaults());
    res.json({ success: true, config });
  } catch (err) {
    res.json({
      success: true,
      config: { ...getEnvCohortDefaults(), source: 'env' }
    });
  }
});

// Authenticate Superadmin (username: admin + env password) or Staff (MongoDB userId + password)
app.post('/api/manage/auth', async (req, res) => {
  try {
    const expected = getConfiguredSecret();
    if (!expected) {
      return res.status(500).json({
        success: false,
        message: 'Server misconfiguration: MANAGEMENT_SECRET environment variable is not set.'
      });
    }

    const username = String((req.body && req.body.username) || 'admin').trim().toLowerCase();
    const password = String((req.body && req.body.password) || '').trim();

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required.'
      });
    }

    if (username === 'admin') {
      if (!safeCompareSecret(password, expected)) {
        return res.status(401).json({ success: false, message: 'Invalid superadmin credentials.' });
      }
      const user = {
        userId: 'admin',
        displayName: 'Superadmin',
        role: 'superadmin',
        scopeType: 'all',
        allowedDomains: []
      };
      const token = createSessionToken(user);
      return res.json({ success: true, token, user });
    }

    const staff = await authenticateStaffUser(username, password);
    if (!staff) {
      return res.status(401).json({
        success: false,
        message: 'Invalid staff ID or password (or account disabled).'
      });
    }

    const token = createSessionToken(staff);
    return res.json({ success: true, token, user: staff });
  } catch (err) {
    console.error('[POST /api/manage/auth]', err);
    return res.status(500).json({ success: false, message: err.message || 'Authentication error.' });
  }
});

// Staff & Permissions Management (Superadmin only)
app.get('/api/manage/staff', requireAuth, requireSuperadmin, async (req, res) => {
  try {
    const staff = await listStaffUsers();
    res.json({ success: true, staff });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/manage/staff', requireAuth, requireSuperadmin, async (req, res) => {
  try {
    const user = await createStaffUser(req.body || {});
    res.status(201).json({ success: true, user });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.patch('/api/manage/staff/:userId', requireAuth, requireSuperadmin, async (req, res) => {
  try {
    const user = await updateStaffUser(req.params.userId, req.body || {});
    res.json({ success: true, user });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.delete('/api/manage/staff/:userId', requireAuth, requireSuperadmin, async (req, res) => {
  try {
    const result = await deleteStaffUser(req.params.userId);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Update active cohort config from /manage (Superadmin only)
app.put('/api/manage/config', requireAuth, requireSuperadmin, async (req, res) => {
  try {
    const { cohortName, tallyFormId, intakesOpen, intakeStartAt, intakeEndAt, selectionUnlockAt } = req.body || {};
    const result = await saveActiveCohortConfig({ cohortName, tallyFormId, intakesOpen, intakeStartAt, intakeEndAt, selectionUnlockAt });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message || 'Failed to update cohort configuration.'
    });
  }
});

// Save Interview Schedule defaults (Date, Time, Venue, Custom Message) — Admin & Superadmin
app.put('/api/manage/interview-config', requireAuth, async (req, res) => {
  try {
    if (!req.user || !['superadmin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Admin or Superadmin access required.'
      });
    }
    const { interviewDate, interviewTime, interviewVenue, interviewCustomMessage } = req.body || {};
    const result = await saveInterviewDefaults(
      { interviewDate, interviewTime, interviewVenue, interviewCustomMessage },
      getEnvCohortDefaults()
    );
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message || 'Failed to update interview details.'
    });
  }
});

// Reset cohort config to Vercel env defaults (Superadmin only)
app.delete('/api/manage/config', requireAuth, requireSuperadmin, async (req, res) => {
  try {
    const result = await resetCohortConfigToEnv(getEnvCohortDefaults());
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to reset cohort configuration.'
    });
  }
});

// DB Diagnostics & Cache Reset (Superadmin only)
app.get('/api/manage/db-status', requireAuth, requireSuperadmin, async (req, res) => {
  const db = await getDbDiagnostics();
  res.json({ success: true, db });
});

app.post('/api/manage/db-reset', requireAuth, requireSuperadmin, async (req, res) => {
  try {
    const db = await resetDbCache();
    res.json({ success: true, db });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

async function resolveReviewerDisplayNames(statuses) {
  if (!statuses || typeof statuses !== 'object') return statuses;
  const displayMap = new Map([['admin', 'Superadmin']]);
  try {
    const staff = await listStaffUsers();
    for (const s of staff) {
      if (s.userId && s.displayName) {
        displayMap.set(String(s.userId).toLowerCase(), s.displayName);
      }
    }
  } catch {
    // ignore staff lookup failure; keep stored reviewedBy
  }
  const out = {};
  for (const [id, rec] of Object.entries(statuses)) {
    if (!rec) continue;
    const rawBy = rec.reviewedBy || '';
    const mappedBy = rawBy ? displayMap.get(String(rawBy).toLowerCase()) || rawBy : '';
    out[id] = { ...rec, reviewedBy: mappedBy };
  }
  return out;
}

// Fetch Tally submissions + review statuses + stats (scoped by user role & allowedDomains)
app.get('/api/manage/submissions', requireAuth, async (req, res) => {
  try {
    const { formId, activeConfig, questions, submissions: rawSubmissions } =
      await fetchAllTallySubmissions(req.query.formId);

    const { statuses: rawStatuses, storageMode } = await getAllStatuses(formId);
    const statuses = await resolveReviewerDisplayNames(rawStatuses);

    const { orderedQuestions, normalized } = normalizeSubmissions(
      questions,
      rawSubmissions,
      statuses
    );

    const visibleSubmissions = normalized.filter((sub) => matchesUserScope(sub, req.user));
    const stats = buildStats(orderedQuestions, visibleSubmissions);

    res.json({
      success: true,
      user: req.user,
      formId,
      cohortConfig: activeConfig,
      storageMode,
      questions: orderedQuestions,
      submissions: visibleSubmissions,
      stats
    });
  } catch (err) {
    console.error('[GET /api/manage/submissions]', err);
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || 'Failed to fetch Tally submissions.'
    });
  }
});

// Fast MongoDB-only sync endpoint (no Tally API call) for near real-time multi-panel updates
app.get('/api/manage/reviews-sync', requireAuth, async (req, res) => {
  try {
    const activeConfig = await getActiveCohortConfig(getEnvCohortDefaults());
    const formId = cleanEnv(req.query.formId) || activeConfig.tallyFormId;
    const { statuses: rawStatuses, storageMode } = await getAllStatuses(formId);
    const statuses = await resolveReviewerDisplayNames(rawStatuses);
    res.json({
      success: true,
      formId,
      cohortConfig: activeConfig,
      storageMode,
      statuses,
      syncedAt: new Date().toISOString()
    });
  } catch (err) {
    console.error('[GET /api/manage/reviews-sync]', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to sync review statuses.'
    });
  }
});

async function resolveCandidateContact(formId, submissionId, fallbackCandidate) {
  if (fallbackCandidate && fallbackCandidate.email) {
    return {
      name: String(fallbackCandidate.name || 'Candidate').trim(),
      email: String(fallbackCandidate.email || '').trim(),
      domain: String(fallbackCandidate.domain || '').trim()
    };
  }
  const { questions, submissions: rawSubmissions } = await fetchAllTallySubmissions(formId);
  const targetRaw = rawSubmissions.filter((s) => s.id === submissionId);
  const { normalized } = normalizeSubmissions(questions, targetRaw, {});
  if (normalized.length === 0) return { name: 'Candidate', email: '', domain: '' };
  return {
    name: normalized[0].summary?.name || 'Candidate',
    email: normalized[0].summary?.email || '',
    domain: normalized[0].summary?.domain || ''
  };
}

// Update candidate shortlist/selection status & optional reviewer note
app.patch('/api/manage/status', requireAuth, async (req, res) => {
  try {
    const {
      submissionId,
      status,
      note,
      formId: bodyFormId,
      includeNoteInEmail = false,
      skipAutoEmail = false,
      candidate: bodyCandidate
    } = req.body || {};
    if (!submissionId) {
      return res.status(400).json({ success: false, message: 'submissionId is required.' });
    }
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${ALLOWED_STATUSES.join(', ')}`
      });
    }

    const noteRequired =
      status !== 'pending' &&
      (req.user.role === 'hiring_team' || ['selected', 'not_selected'].includes(status));
    if (noteRequired && (!note || !String(note).trim())) {
      return res.status(400).json({
        success: false,
        message:
          req.user.role === 'hiring_team'
            ? 'A reviewer note is mandatory for Hiring Team decisions.'
            : 'A reviewer note is mandatory for Interview selection or rejection.'
      });
    }

    if (req.user.role === 'hiring_team') {
      if (!HIRING_TEAM_ALLOWED_STATUSES.has(status)) {
        return res.status(403).json({
          success: false,
          message: 'Hiring team members can only Shortlist or Reject candidates.'
        });
      }

      // Enforce domain/track scope if restricted
      if (req.user.scopeType === 'domains') {
        const { questions, submissions: rawSubmissions } = await fetchAllTallySubmissions(bodyFormId);
        const targetRaw = rawSubmissions.filter((s) => s.id === submissionId);
        const { normalized } = normalizeSubmissions(questions, targetRaw, {});
        if (normalized.length === 0 || !matchesUserScope(normalized[0], req.user)) {
          return res.status(403).json({
            success: false,
            message: 'You do not have permission to review this candidate.'
          });
        }
      }
    } else if (req.user.role === 'admin' && !ADMIN_ALLOWED_STATUSES.has(status)) {
      return res.status(403).json({
        success: false,
        message: 'Admins cannot reset a candidate to unreviewed pending state.'
      });
    }

    const activeConfig = await getActiveCohortConfig(getEnvCohortDefaults());
    const targetFormId = cleanEnv(bodyFormId) || activeConfig.tallyFormId;
    const effectiveCohortName =
      targetFormId === LEGACY_FALL_2026_FORM_ID
        ? LEGACY_FALL_2026_COHORT_NAME
        : activeConfig.cohortName;
    const cohortSlug = slugifyCohort(effectiveCohortName);
    const currentReview = await getCandidateReview(targetFormId, submissionId);
    const currentStatus = currentReview.status || 'pending';

    // Hiring team members cannot edit a candidate once already reviewed
    if (req.user.role === 'hiring_team' && currentStatus !== 'pending') {
      return res.status(403).json({
        success: false,
        message: 'This application has already been reviewed and is locked for Hiring Team members.'
      });
    }

    // Admin cannot act on Pending applications until a Hiring Team member shortlists them first
    if (req.user.role === 'admin' && currentStatus === 'pending') {
      return res.status(403).json({
        success: false,
        message: 'Pending applications must be shortlisted by the Hiring Team before an Admin can confirm or decide.'
      });
    }

    // Admin cannot edit final or rejected decisions once recorded (Superadmin only)
    if (req.user.role === 'admin' && ['selected', 'not_selected', 'not_shortlisted'].includes(currentStatus)) {
      return res.status(403).json({
        success: false,
        message: 'Final decision has already been recorded.'
      });
    }

    // Stage-gating: Final selection/rejection requires candidate to be approved for interview AND marked Present
    if (['selected', 'not_selected'].includes(status)) {
      if (!['shortlist_confirmed', 'selected', 'not_selected'].includes(currentStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Candidate must be approved for interview before selection or rejection.'
        });
      }

      if (currentStatus === 'shortlist_confirmed' && !currentReview.attendance?.present) {
        return res.status(400).json({
          success: false,
          message: 'Candidate must be marked Present via Attendance check-in before selection or rejection.'
        });
      }

      if (activeConfig.selectionUnlockAt && req.user.role !== 'superadmin') {
        const unlockDate = parseIstDate(activeConfig.selectionUnlockAt);
        if (unlockDate && Date.now() < unlockDate.getTime()) {
          return res.status(403).json({
            success: false,
            message: `Interview selection & rejection unlocks on ${formatIstDateTime(unlockDate)}.`
          });
        }
      }
    }

    // Stage-gating: Approving for interview requires candidate to be shortlisted first
    if (status === 'shortlist_confirmed' && currentStatus === 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Candidate must be shortlisted first before approving for interview.'
      });
    }

    const reviewerName = req.user.displayName || req.user.userId;
    const result = await setCandidateStatus(
      targetFormId,
      cohortSlug,
      submissionId,
      status,
      note,
      reviewerName,
      req.user.role
    );

    // Automated notification triggers:
    // - shortlisted (Hiring Team initial shortlist): automatically notify "Application Under Review"
    // - shortlist_confirmed (Admin confirms shortlist): automatically notify shortlisted
    // - not_shortlisted, selected, not_selected, interview_invite: sent manually from their tabs
    let emailResult = null;
    const shouldAutoEmail =
      !skipAutoEmail &&
      currentStatus !== status &&
      ['shortlisted', 'shortlist_confirmed'].includes(status);

    if (shouldAutoEmail) {
      const resendCfg = getResendConfig();
      if (!resendCfg.apiKey) {
        emailResult = { skipped: true, reason: 'RESEND_API_KEY not configured' };
      } else {
        try {
          const contact = await resolveCandidateContact(targetFormId, submissionId, bodyCandidate);
          if (!contact.email) {
            emailResult = { sent: false, error: 'Candidate email address not found in submission.' };
          } else {
            const effectiveCohortName =
              targetFormId === LEGACY_FALL_2026_FORM_ID
                ? LEGACY_FALL_2026_COHORT_NAME
                : activeConfig.cohortName;
            const useNote = status === 'not_shortlisted' && Boolean(includeNoteInEmail);
            const sentInfo = await sendHiringEmail({
              to: contact.email,
              type: status,
              candidateName: contact.name,
              applicationId: submissionId,
              domain: contact.domain,
              cohortName: effectiveCohortName,
              note: result.record.note || '',
              includeNote: useNote
            });
            const updatedAfterLog = await recordCandidateEmailLog(
              targetFormId,
              cohortSlug,
              submissionId,
              {
                emailType: status,
                to: sentInfo.to,
                resendId: sentInfo.id,
                includeNote: useNote
              }
            );
            if (updatedAfterLog) {
              result.record = updatedAfterLog;
            }
            emailResult = { sent: true, to: sentInfo.to, id: sentInfo.id, emailType: status };
          }
        } catch (emailErr) {
          console.error('[PATCH /api/manage/status auto-email]', emailErr);
          emailResult = { sent: false, error: emailErr.message || 'Failed to send email.' };
        }
      }
    }

    res.json({
      success: true,
      formId: targetFormId,
      emailResult,
      ...result
    });
  } catch (err) {
    console.error('[PATCH /api/manage/status]', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to update candidate status.'
    });
  }
});

// Send hiring emails manually (individual or bulk) — Admin & Superadmin
app.post('/api/manage/send-email', requireAuth, async (req, res) => {
  try {
    if (!req.user || !['superadmin', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only Admins and Superadmins can dispatch candidate emails.'
      });
    }

    const {
      emailType,
      candidates,
      includeNote = false,
      interviewDate = '',
      interviewTime = '',
      interviewVenue = '',
      customMessage = '',
      saveAsDefaultInterviewConfig = false,
      formId: bodyFormId
    } = req.body || {};

    const ALLOWED_EMAIL_TYPES = [
      'shortlisted',
      'shortlist_confirmed',
      'interview_invite',
      'interview_qr_pass',
      'whatsapp_invite',
      'selected',
      'not_shortlisted',
      'not_selected'
    ];
    if (!ALLOWED_EMAIL_TYPES.includes(emailType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid emailType. Allowed: ${ALLOWED_EMAIL_TYPES.join(', ')}`
      });
    }

    if (!Array.isArray(candidates) || candidates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one candidate must be selected.'
      });
    }

    const activeConfig = await getActiveCohortConfig(getEnvCohortDefaults());
    const targetFormId = cleanEnv(bodyFormId) || activeConfig.tallyFormId;
    const effectiveCohortName =
      targetFormId === LEGACY_FALL_2026_FORM_ID
        ? LEGACY_FALL_2026_COHORT_NAME
        : activeConfig.cohortName;
    const cohortSlug = slugifyCohort(effectiveCohortName);

    let savedConfig = activeConfig;
    if (emailType === 'interview_invite' && saveAsDefaultInterviewConfig) {
      const saved = await saveInterviewDefaults(
        {
          interviewDate,
          interviewTime,
          interviewVenue,
          interviewCustomMessage: customMessage
        },
        getEnvCohortDefaults()
      );
      if (saved && saved.config) savedConfig = saved.config;
    }

    const { statuses } = await getAllStatuses(targetFormId);

    let tallyFallbackMap = null;
    const getTallyMap = async () => {
      if (tallyFallbackMap) return tallyFallbackMap;
      const { questions, submissions: rawSubmissions } = await fetchAllTallySubmissions(targetFormId);
      const { normalized } = normalizeSubmissions(questions, rawSubmissions, statuses);
      tallyFallbackMap = new Map(normalized.map((s) => [s.id, s]));
      return tallyFallbackMap;
    };

    const itemsToSend = [];
    for (const c of candidates) {
      const submissionId = String((c && c.submissionId) || '').trim();
      if (!submissionId) continue;

      let candidateName = String((c && c.name) || '').trim();
      let candidateEmail = String((c && c.email) || '').trim();
      let candidateDomain = String((c && c.domain) || '').trim();

      if (!candidateEmail || !candidateName) {
        const map = await getTallyMap();
        const found = map.get(submissionId);
        if (found) {
          candidateName = candidateName || found.summary?.name || 'Candidate';
          candidateEmail = candidateEmail || found.summary?.email || '';
          candidateDomain = candidateDomain || found.summary?.domain || '';
        }
      }

      const reviewRec = statuses[submissionId] || { status: 'pending', note: '' };
      const allowNote = ['not_shortlisted', 'not_selected'].includes(emailType) && Boolean(includeNote);

      itemsToSend.push({
        submissionId,
        type: emailType,
        to: candidateEmail,
        candidateName: candidateName || 'Candidate',
        applicationId: submissionId,
        domain: candidateDomain,
        cohortName: effectiveCohortName,
        note: allowNote ? reviewRec.note || '' : '',
        includeNote: allowNote,
        interviewDate: interviewDate || savedConfig.interviewDate || '',
        interviewTime: interviewTime || savedConfig.interviewTime || '',
        interviewVenue: interviewVenue || savedConfig.interviewVenue || '',
        customMessage: customMessage !== undefined ? customMessage : savedConfig.interviewCustomMessage || ''
      });
    }

    const results = await sendHiringEmailBatch(itemsToSend);
    const updatedRecords = [];
    let sentCount = 0;
    let failedCount = 0;

    for (const r of results) {
      if (r.ok) {
        sentCount += 1;
        const rec = await recordCandidateEmailLog(targetFormId, cohortSlug, r.submissionId, {
          emailType: r.type,
          to: r.to,
          resendId: r.id,
          includeNote: r.includeNote
        });
        if (rec) updatedRecords.push(rec);
      } else {
        failedCount += 1;
      }
    }

    res.json({
      success: true,
      sentCount,
      failedCount,
      results,
      updatedRecords,
      cohortConfig: savedConfig
    });
  } catch (err) {
    console.error('[POST /api/manage/send-email]', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to send emails.'
    });
  }
});

// Import legacy CSV candidates (Superadmin only)
app.post('/api/manage/legacy-import', requireAuth, async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'superadmin') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only Superadmin can import legacy cohort candidates.'
      });
    }

    const { formId: bodyFormId, candidates } = req.body || {};
    const targetFormId = cleanEnv(bodyFormId) || LEGACY_FALL_2026_FORM_ID;
    if (!Array.isArray(candidates) || candidates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No candidate rows found in the uploaded CSV.'
      });
    }

    const result = await importLegacyCandidates(targetFormId, candidates, 'shortlist_confirmed');
    return res.json({
      success: true,
      formId: targetFormId,
      imported: result.imported,
      storageMode: result.storageMode
    });
  } catch (err) {
    console.error('[POST /api/manage/legacy-import]', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Failed to import legacy candidates.'
    });
  }
});

// Mark interview attendance via QR scan or manual Application ID (Hiring Team, Admin, Superadmin)
app.post('/api/manage/attendance', requireAuth, async (req, res) => {
  try {
    const { submissionId: rawId, present = true, formId: bodyFormId } = req.body || {};
    const submissionId = String(rawId || '').trim();
    if (!submissionId) {
      return res.status(400).json({ success: false, message: 'Application / Submission ID is required.' });
    }

    const activeConfig = await getActiveCohortConfig(getEnvCohortDefaults());
    const targetFormId = cleanEnv(bodyFormId) || activeConfig.tallyFormId;
    const effectiveCohortName =
      targetFormId === LEGACY_FALL_2026_FORM_ID
        ? LEGACY_FALL_2026_COHORT_NAME
        : activeConfig.cohortName;
    const cohortSlug = slugifyCohort(effectiveCohortName);

    const { questions, submissions: rawSubmissions } = await fetchAllTallySubmissions(targetFormId);
    const { statuses } = await getAllStatuses(targetFormId);
    const { normalized } = normalizeSubmissions(questions, rawSubmissions, statuses);
    const found = normalized.find((s) => s.id.toLowerCase() === submissionId.toLowerCase());

    if (!found) {
      return res.status(404).json({
        success: false,
        message: `No application found matching ID "${submissionId}".`
      });
    }

    if (!matchesUserScope(found, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to mark attendance for this candidate.'
      });
    }

    if (found.status !== 'shortlist_confirmed') {
      return res.status(400).json({
        success: false,
        message: `${found.summary?.name || found.id} is "${found.status}". Only candidates called for Interview (double shortlisted) can be marked present.`,
        candidate: {
          id: found.id,
          status: found.status,
          summary: found.summary
        }
      });
    }

    const markedBy = req.user.displayName || req.user.userId;
    const result = await markCandidateAttendance(targetFormId, cohortSlug, found.id, Boolean(present), markedBy);

    res.json({
      success: true,
      alreadyMarked: Boolean(found.attendance?.present) && Boolean(present),
      tokenNumber: result.record.attendance?.tokenNumber ?? null,
      record: result.record,
      candidate: {
        id: found.id,
        status: found.status,
        summary: found.summary,
        attendance: result.record.attendance
      }
    });
  } catch (err) {
    console.error('[POST /api/manage/attendance]', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to record attendance.'
    });
  }
});

const EXPORT_STATUS_LABELS = {
  all: 'All_Applicants',
  pending: 'Pending',
  shortlisted: 'Shortlisted',
  shortlist_confirmed: 'Interview',
  present_queue: 'Present_Queue',
  present: 'Present_Queue',
  selected: 'Selected',
  not_shortlisted: 'Not_Shortlisted',
  not_selected: 'Rejected'
};

// Export CSV with all Tally fields + review status + notes (supports ?status=all|pending|shortlisted|shortlist_confirmed|present_queue|selected|not_shortlisted|not_selected|admin_queue)
app.get('/api/manage/export', requireAuth, async (req, res) => {
  try {
    const rawStatus = String(req.query.status || 'all').trim().toLowerCase();
    const filterStatus = rawStatus === 'admin_queue' ? 'shortlisted' : rawStatus === 'present' ? 'present_queue' : rawStatus;
    if (filterStatus !== 'all' && filterStatus !== 'present_queue' && !ALLOWED_STATUSES.includes(filterStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid export status. Allowed: all, present_queue, ${ALLOWED_STATUSES.join(', ')}`
      });
    }

    const { formId, activeConfig, questions, submissions: rawSubmissions } =
      await fetchAllTallySubmissions(req.query.formId);

    const { statuses } = await getAllStatuses(formId);

    const { orderedQuestions, normalized } = normalizeSubmissions(
      questions,
      rawSubmissions,
      statuses
    );
    const visibleSubmissions = normalized.filter((sub) => {
      if (!matchesUserScope(sub, req.user)) return false;
      if (filterStatus === 'present_queue') {
        return sub.status === 'shortlist_confirmed' && Boolean(sub.attendance?.present);
      }
      return filterStatus === 'all' || sub.status === filterStatus;
    });

    if (filterStatus === 'present_queue') {
      visibleSubmissions.sort((a, b) => {
        const ta = typeof a.attendance?.tokenNumber === 'number' ? a.attendance.tokenNumber : Number.MAX_SAFE_INTEGER;
        const tb = typeof b.attendance?.tokenNumber === 'number' ? b.attendance.tokenNumber : Number.MAX_SAFE_INTEGER;
        return ta - tb;
      });
    }

    const headers = [
      'Submission ID',
      'Cohort',
      'Submitted At',
      'Review Status',
      'Attendance Token',
      'Reviewed By',
      'Reviewer Note',
      ...orderedQuestions.map((q) => q.title)
    ];

    const rows = visibleSubmissions.map((sub) => {
      const answerMap = new Map(sub.answers.map((a) => [a.questionId, a.value]));
      return [
        escapeCsvCell(sub.id),
        escapeCsvCell(activeConfig.cohortName),
        escapeCsvCell(sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : ''),
        escapeCsvCell(sub.status),
        escapeCsvCell(sub.attendance?.tokenNumber ? `Token #${sub.attendance.tokenNumber}` : ''),
        escapeCsvCell(sub.reviewedBy || ''),
        escapeCsvCell(sub.note),
        ...orderedQuestions.map((q) => escapeCsvCell(answerMap.get(q.id) || ''))
      ].join(',');
    });

    const slug = slugifyCohort(activeConfig.cohortName) || 'Cohort';
    const stageSuffix = EXPORT_STATUS_LABELS[filterStatus] || 'Applicants';
    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="CodeLABS_${slug}_${stageSuffix}.csv"`
    );
    res.status(200).send(csv);
  } catch (err) {
    console.error('[GET /api/manage/export]', err);
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || 'Failed to export CSV.'
    });
  }
});

const TALLY_CACHE_TTL_MS = 60 * 1000;
const tallySubmissionsCache = new Map();
const STATUS_LOOKUP_WINDOW_MS = 5 * 60 * 1000;
const STATUS_LOOKUP_MAX_REQUESTS = 20;
const statusLookupRateMap = new Map();

function normalizePhoneDigits(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function checkStatusLookupRateLimit(ip) {
  const now = Date.now();
  const entry = statusLookupRateMap.get(ip);
  if (!entry || now - entry.windowStart > STATUS_LOOKUP_WINDOW_MS) {
    statusLookupRateMap.set(ip, { count: 1, windowStart: now });
    return true;
  }
  if (entry.count >= STATUS_LOOKUP_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

async function getCachedTallySubmissions(formId) {
  const cached = tallySubmissionsCache.get(formId);
  if (cached && Date.now() - cached.fetchedAt < TALLY_CACHE_TTL_MS) {
    return cached;
  }
  const data = await fetchAllTallySubmissions(formId);
  const next = { ...data, fetchedAt: Date.now() };
  tallySubmissionsCache.set(formId, next);
  return next;
}

function resolvePublicStage(sub, activeConfig) {
  const logs = Array.isArray(sub.emailLogs) ? sub.emailLogs : [];
  const hasEmail = (type) => logs.some((entry) => entry && entry.emailType === type);
  const status = sub.status || 'pending';

  const history = Array.isArray(sub.history) ? sub.history : [];
  const findLatestHistoryAt = (statuses) => {
    for (let i = history.length - 1; i >= 0; i -= 1) {
      const item = history[i];
      if (item && statuses.includes(item.status) && item.at) {
        return item.at;
      }
    }
    return null;
  };
  const findLatestEmailAt = (type) => {
    for (let i = logs.length - 1; i >= 0; i -= 1) {
      const entry = logs[i];
      if (entry && entry.emailType === type && entry.sentAt) {
        return entry.sentAt;
      }
    }
    return null;
  };

  const isLegacyCohort = activeConfig?.tallyFormId === LEGACY_FALL_2026_FORM_ID;
  const stepTimestamps = {
    1: isLegacyCohort ? null : sub.submittedAt || null,
    2: isLegacyCohort ? null : findLatestHistoryAt(['shortlisted', 'not_shortlisted']) || null,
    3: isLegacyCohort ? null : findLatestHistoryAt(['shortlist_confirmed']) || null,
    4: findLatestEmailAt('interview_invite') || findLatestEmailAt('interview_qr_pass') || sub.attendance?.markedAt || null,
    5:
      findLatestEmailAt('selected') ||
      findLatestEmailAt('not_selected') ||
      null
  };

  const hasInterviewPass = hasEmail('interview_invite') || hasEmail('interview_qr_pass');
  const interviewDetails = hasInterviewPass
    ? {
        date: activeConfig.interviewDate || '',
        time: activeConfig.interviewTime || '',
        venue: activeConfig.interviewVenue || ''
      }
    : null;

  if (status === 'pending') {
    return {
      key: 'submitted',
      label: 'Application Submitted',
      description: 'Your application has been received and is queued for initial review by the hiring team.',
      tone: 'neutral',
      step: 1,
      timestampLabel: 'Submitted on',
      updatedAt: sub.submittedAt || null,
      stepTimestamps,
      tokenNumber: null,
      interviewDetails: null
    };
  }

  if (status === 'shortlisted' || (status === 'not_shortlisted' && !hasEmail('not_shortlisted'))) {
    return {
      key: 'under_review',
      label: 'Under Review',
      description: 'Your application is currently being evaluated by the CodeLABS hiring team.',
      tone: 'warning',
      step: 2,
      timestampLabel: 'Under review since',
      updatedAt: findLatestHistoryAt(['shortlisted', 'not_shortlisted']) || sub.updatedAt || null,
      stepTimestamps,
      tokenNumber: null,
      interviewDetails: null
    };
  }

  if (status === 'not_shortlisted') {
    return {
      key: 'not_shortlisted',
      label: 'Not Shortlisted',
      description: 'Thank you for applying. Your application was not shortlisted for the interview round in this cohort.',
      tone: 'danger',
      step: 2,
      timestampLabel: 'Updated on',
      updatedAt: findLatestEmailAt('not_shortlisted') || findLatestHistoryAt(['not_shortlisted']) || sub.updatedAt || null,
      stepTimestamps,
      tokenNumber: null,
      interviewDetails: null
    };
  }

  if (status === 'shortlist_confirmed') {
    if (sub.attendance?.present) {
      const tokenNumber = typeof sub.attendance.tokenNumber === 'number' ? sub.attendance.tokenNumber : null;
      return {
        key: 'attendance_marked',
        label: tokenNumber ? `Interview Present (Token #${tokenNumber})` : 'Interview Attendance Marked',
        description: 'Your interview attendance has been verified. Final results will be announced after interviews conclude.',
        tone: 'success',
        step: 4,
        timestampLabel: 'Marked present on',
        updatedAt: sub.attendance.markedAt || sub.updatedAt || null,
        stepTimestamps,
        tokenNumber,
        interviewDetails
      };
    }
    if (hasInterviewPass) {
      return {
        key: 'interview_scheduled',
        label: 'Interview Scheduled',
        description: hasEmail('interview_qr_pass')
          ? 'You are shortlisted for the interview round. Check your email for your QR pass and schedule details.'
          : 'You are shortlisted for the interview round. Check your email for your interview schedule details.',
        tone: 'info',
        step: 4,
        timestampLabel: 'Invite sent on',
        updatedAt:
          findLatestEmailAt('interview_invite') ||
          findLatestEmailAt('interview_qr_pass') ||
          findLatestHistoryAt(['shortlist_confirmed']) ||
          sub.updatedAt ||
          null,
        stepTimestamps,
        tokenNumber: null,
        interviewDetails
      };
    }
    return {
      key: 'shortlisted',
      label: 'Shortlisted',
      description: 'Congratulations! You have been shortlisted. Interview schedule details will be sent to your email soon.',
      tone: 'info',
      step: 3,
      timestampLabel: 'Shortlisted on',
      updatedAt: isLegacyCohort ? null : findLatestHistoryAt(['shortlist_confirmed']) || sub.updatedAt || null,
      stepTimestamps,
      tokenNumber: null,
      interviewDetails: null
    };
  }

  if (status === 'selected' && hasEmail('selected')) {
    return {
      key: 'selected',
      label: 'Selected',
      description: 'Congratulations! You have been selected to join CodeLABS. Check your inbox for onboarding details.',
      tone: 'success',
      step: 5,
      timestampLabel: 'Selected on',
      updatedAt: findLatestEmailAt('selected') || findLatestHistoryAt(['selected']) || sub.updatedAt || null,
      stepTimestamps,
      tokenNumber: typeof sub.attendance?.tokenNumber === 'number' ? sub.attendance.tokenNumber : null,
      interviewDetails: null
    };
  }

  if (status === 'not_selected' && hasEmail('not_selected')) {
    return {
      key: 'not_selected',
      label: 'Not Selected',
      description: 'Thank you for interviewing with CodeLABS. Unfortunately, you were not selected for this cohort.',
      tone: 'danger',
      step: 5,
      timestampLabel: 'Updated on',
      updatedAt: findLatestEmailAt('not_selected') || findLatestHistoryAt(['not_selected']) || sub.updatedAt || null,
      stepTimestamps,
      tokenNumber: null,
      interviewDetails: null
    };
  }

  return {
    key: 'final_review',
    label: 'Under Final Review',
    description: 'Your interview evaluation is currently in progress. Final decisions will be shared via email.',
    tone: 'warning',
    step: 5,
    timestampLabel: 'In final review since',
    updatedAt: sub.attendance?.markedAt || findLatestHistoryAt(['selected', 'not_selected', 'shortlist_confirmed']) || sub.updatedAt || null,
    stepTimestamps,
    tokenNumber: typeof sub.attendance?.tokenNumber === 'number' ? sub.attendance.tokenNumber : null,
    interviewDetails
  };
}

// Public candidate status lookup (Email + Mobile Number verification, masked until decision email sent)
app.post('/api/public/status', async (req, res) => {
  try {
    const clientIp =
      (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
      req.socket?.remoteAddress ||
      'unknown';
    if (!checkStatusLookupRateLimit(clientIp)) {
      return res.status(429).json({
        success: false,
        message: 'Too many status checks. Please wait a few minutes and try again.'
      });
    }

    const idInput = String(req.body?.id || '').trim();
    const emailInput = String(req.body?.email || '').trim().toLowerCase();
    const phoneInput = normalizePhoneDigits(req.body?.phone);

    if (!idInput && (!emailInput || !emailInput.includes('@') || phoneInput.length < 7)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address and mobile number.'
      });
    }

    const activeConfig = await getActiveCohortConfig(getEnvCohortDefaults());
    const [{ questions, submissions: rawSubmissions }, { statuses: statusMap }] = await Promise.all([
      getCachedTallySubmissions(activeConfig.tallyFormId),
      getAllStatuses(activeConfig.tallyFormId)
    ]);

    const { normalized } = normalizeSubmissions(questions, rawSubmissions, statusMap);
    const isIdLookup = Boolean(idInput);
    const findMatch = (list) =>
      isIdLookup
        ? list.find((sub) => String(sub.id || '').trim() === idInput)
        : list.find((sub) => {
            const subEmail = String(sub.summary?.email || '').trim().toLowerCase();
            const subPhone = normalizePhoneDigits(sub.summary?.phone);
            return subEmail === emailInput && subPhone === phoneInput;
          });

    let matchedCohortConfig = activeConfig;
    let match = findMatch(normalized);

    if (!match && activeConfig.tallyFormId !== LEGACY_FALL_2026_FORM_ID) {
      const [legacyData, { statuses: legacyStatusMap }] = await Promise.all([
        fetchAllTallySubmissions(LEGACY_FALL_2026_FORM_ID),
        getAllStatuses(LEGACY_FALL_2026_FORM_ID)
      ]);
      const { normalized: legacyNormalized } = normalizeSubmissions(
        legacyData.questions,
        legacyData.submissions,
        legacyStatusMap
      );
      const legacyMatch = findMatch(legacyNormalized);
      if (legacyMatch) {
        match = legacyMatch;
        matchedCohortConfig = legacyData.activeConfig;
      }
    }

    if (!match) {
      return res.status(404).json({
        success: false,
        message: isIdLookup
          ? 'No application found for this Application ID.'
          : 'No application found matching that email address and mobile number.'
      });
    }

    const stage = resolvePublicStage(match, matchedCohortConfig);

    return res.json({
      success: true,
      application: {
        applicationId: match.id,
        cohortName: matchedCohortConfig.cohortName,
        candidateName: match.summary?.name || 'Applicant',
        domain: match.summary?.domain || '',
        submittedAt: match.submittedAt,
        stage
      }
    });
  } catch (err) {
    console.error('[POST /api/public/status]', err);
    return res.status(500).json({
      success: false,
      message: 'Unable to check application status right now. Please try again shortly.'
    });
  }
});

const AGENT_KEY_SALT = '83515d5ab1ef1313301038cc24446c73';
const AGENT_KEY_HASH = '4d57ad4e6a616a42c0a2636efc5220a1ce6e1749c118e3df53e4f174cb88624c';

function timingSafeHexEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

function verifyAgentApiKey(req) {
  const headerBearer = String(req.headers.authorization || '').startsWith('Bearer ')
    ? String(req.headers.authorization || '').slice(7).trim()
    : '';
  const provided = String(
    req.query?.key || req.headers['x-api-key'] || headerBearer || ''
  ).trim();

  if (!provided) return false;

  const envOverride = String(process.env.AGENT_API_KEY || '').trim();
  if (envOverride && timingSafeHexEqual(provided, envOverride)) {
    return true;
  }

  const candidateHash = crypto
    .createHash('sha256')
    .update(`${AGENT_KEY_SALT}:${provided}`)
    .digest('hex');

  return timingSafeHexEqual(candidateHash, AGENT_KEY_HASH);
}

function formatApplicationStatusText({ match, matchedCohortConfig, stage }) {
  const lines = [
    `Application Status: ${stage.label}`,
    `Application ID: ${match.id}`,
    `Candidate Name: ${match.summary?.name || 'Applicant'}`,
    `Email: ${match.summary?.email || 'N/A'}`,
    `Roll No: ${match.summary?.rollNo || 'N/A'}`,
    `Cohort: ${matchedCohortConfig.cohortName || 'CodeLABS'}`,
    `Domain: ${match.summary?.domain || 'N/A'}`,
    `Submitted At: ${match.submittedAt ? formatIstDateTime(match.submittedAt) : 'N/A'}`,
    `Stage Key: ${stage.key}`,
    `Step: ${stage.step}/5`,
    `Status Detail: ${stage.description}`
  ];

  if (stage.updatedAt) {
    lines.push(`${stage.timestampLabel || 'Updated on'}: ${formatIstDateTime(stage.updatedAt)}`);
  }
  if (typeof stage.tokenNumber === 'number') {
    lines.push(`Token Number: #${stage.tokenNumber}`);
  }
  if (stage.interviewDetails) {
    if (stage.interviewDetails.date) lines.push(`Interview Date: ${stage.interviewDetails.date}`);
    if (stage.interviewDetails.time) lines.push(`Interview Time: ${stage.interviewDetails.time}`);
    if (stage.interviewDetails.venue) lines.push(`Interview Venue: ${stage.interviewDetails.venue}`);
  }

  return lines.join('\n');
}

function normalizeRollQuery(value) {
  return String(value || '').trim().toLowerCase().replace(/[\s-]+/g, '');
}

function findMatchingApplications(list, { idInput, emailInput, rollInput, genericQuery }) {
  const byExactId = (target) =>
    list.filter((sub) => String(sub.id || '').trim() === target);
  const byEmail = (target) => {
    const cleanEmail = target.trim().toLowerCase();
    return list.filter((sub) => String(sub.summary?.email || '').trim().toLowerCase() === cleanEmail);
  };
  const byRoll = (target) => {
    const cleanRoll = normalizeRollQuery(target);
    if (!cleanRoll) return [];
    return list.filter((sub) => normalizeRollQuery(sub.summary?.rollNo) === cleanRoll);
  };

  if (emailInput) return byEmail(emailInput);
  if (rollInput) return byRoll(rollInput);

  const query = idInput || genericQuery;
  if (!query) return [];

  const exactMatches = byExactId(query);
  if (exactMatches.length > 0) return exactMatches;

  if (query.includes('@')) {
    const emailMatches = byEmail(query);
    if (emailMatches.length > 0) return emailMatches;
  }

  return byRoll(query);
}

async function handleAgentApplicationStatus(req, res) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (!verifyAgentApiKey(req)) {
    return res.status(401).send('Unauthorized: Invalid or missing API key.');
  }

  try {
    const idInput = String(
      req.params?.id || req.query?.id || req.query?.submissionId || req.query?.applicationId || ''
    ).trim();
    const emailInput = String(req.query?.email || '').trim();
    const rollInput = String(
      req.query?.roll || req.query?.rollNo || req.query?.rollNumber || ''
    ).trim();
    const genericQuery = String(req.query?.q || '').trim();

    if (!idInput && !emailInput && !rollInput && !genericQuery) {
      return res
        .status(400)
        .send('Bad Request: Provide ?id=<APPLICATION_ID>, ?email=<EMAIL>, or ?roll=<ROLL_NO>.');
    }

    const searchParams = { idInput, emailInput, rollInput, genericQuery };
    const activeConfig = await getActiveCohortConfig(getEnvCohortDefaults());
    const [{ questions, submissions: rawSubmissions }, { statuses: statusMap }] = await Promise.all([
      getCachedTallySubmissions(activeConfig.tallyFormId),
      getAllStatuses(activeConfig.tallyFormId)
    ]);

    const { normalized } = normalizeSubmissions(questions, rawSubmissions, statusMap);
    const activeMatches = findMatchingApplications(normalized, searchParams).map((match) => ({
      match,
      matchedCohortConfig: activeConfig
    }));

    let allMatches = [...activeMatches];

    if (allMatches.length === 0 && activeConfig.tallyFormId !== LEGACY_FALL_2026_FORM_ID) {
      const [legacyData, { statuses: legacyStatusMap }] = await Promise.all([
        fetchAllTallySubmissions(LEGACY_FALL_2026_FORM_ID),
        getAllStatuses(LEGACY_FALL_2026_FORM_ID)
      ]);
      const { normalized: legacyNormalized } = normalizeSubmissions(
        legacyData.questions,
        legacyData.submissions,
        legacyStatusMap
      );
      const legacyMatches = findMatchingApplications(legacyNormalized, searchParams).map((match) => ({
        match,
        matchedCohortConfig: legacyData.activeConfig
      }));
      allMatches = legacyMatches;
    }

    if (allMatches.length === 0) {
      const label = emailInput || rollInput || idInput || genericQuery;
      return res.status(404).send(`Not Found: No application found for "${label}".`);
    }

    if (allMatches.length === 1) {
      const { match, matchedCohortConfig } = allMatches[0];
      const stage = resolvePublicStage(match, matchedCohortConfig);
      return res.status(200).send(formatApplicationStatusText({ match, matchedCohortConfig, stage }));
    }

    const blocks = allMatches.map(({ match, matchedCohortConfig }, idx) => {
      const stage = resolvePublicStage(match, matchedCohortConfig);
      return `[Match ${idx + 1}/${allMatches.length}]\n${formatApplicationStatusText({ match, matchedCohortConfig, stage })}`;
    });
    return res.status(200).send(blocks.join('\n\n---\n\n'));
  } catch (err) {
    console.error('[GET /api/applicationstatus]', err);
    return res.status(500).send('Error: Unable to retrieve application status right now.');
  }
}

app.get('/api/applicationstatus', handleAgentApplicationStatus);
app.get('/api/applicationstatus/:id', handleAgentApplicationStatus);

if (require.main === module) {
  const PORT = process.env.PORT || 5001;
  app.listen(PORT, () => {
    console.log(`[CodeLABS Management API] Listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
