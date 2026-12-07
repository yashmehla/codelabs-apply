const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const dotenv = require('dotenv');
const {
  ALLOWED_STATUSES,
  getAllStatuses,
  setCandidateStatus,
  getActiveCohortConfig,
  saveActiveCohortConfig,
  resetCohortConfigToEnv,
  getDbDiagnostics,
  resetDbCache
} = require('./statusStore');

dotenv.config();

const app = express();
const DEFAULT_FORM_ID = 'e5aP7o';
const DEFAULT_COHORT_NAME = 'Winter 2K27';
const TALLY_API_BASE = 'https://api.tally.so';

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
  return { cohortName, tallyFormId, intakesOpen };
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

function requireManagementAuth(req, res, next) {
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
    (req.body && req.body.password) ||
    '';

  if (!safeCompareSecret(provided, expected)) {
    return res.status(401).json({
      success: false,
      message: 'Invalid management password.'
    });
  }

  return next();
}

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
  const apiKey = cleanEnv(process.env.TALLY_API_KEY);
  if (!apiKey) {
    const err = new Error('Server misconfiguration: TALLY_API_KEY environment variable is not set.');
    err.statusCode = 500;
    throw err;
  }

  const activeConfig = await getActiveCohortConfig(getEnvCohortDefaults());
  const formId = cleanEnv(formIdOverride) || activeConfig.tallyFormId;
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

function extractHighlightField(answers, patterns) {
  for (const pat of patterns) {
    const match = answers.find((a) => pat.test(a.title) && a.value);
    if (match) return match.value;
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
      updatedAt: saved.updatedAt || null,
      summary: {
        name:
          extractHighlightField(answers, [/\bfull\s*name\b/i, /\bname\b/i, /first\s*name/i]) ||
          'Unnamed Candidate',
        email: extractHighlightField(answers, [/\bemail\b/i, /e-mail/i]),
        phone: extractHighlightField(answers, [/phone/i, /mobile/i, /whatsapp/i, /contact/i]),
        rollNo: extractHighlightField(answers, [/roll/i, /registration/i, /urn/i, /id\s*number/i]),
        domain: extractHighlightField(answers, [/domain/i, /track/i, /team/i, /department/i, /role/i, /interest/i]),
        year: extractHighlightField(answers, [/year/i, /semester/i, /batch/i])
      },
      answers
    };
  });

  normalized.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  return { orderedQuestions, normalized };
}

function buildStats(orderedQuestions, submissions) {
  const byStatus = {
    pending: 0,
    shortlisted: 0,
    not_shortlisted: 0,
    selected: 0,
    not_selected: 0
  };

  let completed = 0;
  let partial = 0;
  const dateCounts = new Map();

  for (const sub of submissions) {
    byStatus[sub.status] = (byStatus[sub.status] || 0) + 1;
    if (sub.isCompleted) completed += 1;
    else partial += 1;

    if (sub.submittedAt) {
      const day = new Date(sub.submittedAt).toISOString().slice(0, 10);
      dateCounts.set(day, (dateCounts.get(day) || 0) + 1);
    }
  }

  const byDate = Array.from(dateCounts.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, count]) => ({ date, count }));

  const CHOICE_TYPES = new Set([
    'MULTIPLE_CHOICE',
    'DROPDOWN',
    'CHECKBOXES',
    'MULTI_SELECT',
    'LINEAR_SCALE',
    'RATING'
  ]);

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
        counts.set(part, (counts.get(part) || 0) + 1);
      }
    }

    const isCategorical =
      CHOICE_TYPES.has(q.type) ||
      (counts.size >= 2 &&
        counts.size <= 10 &&
        answeredCount >= 2 &&
        !/name|email|phone|roll|github|linkedin|link|url|why|sop|purpose/i.test(q.title));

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
    breakdowns
  };
}

function escapeCsvCell(val) {
  const str = val === undefined || val === null ? '' : String(val);
  return `"${str.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
}

// Health check
app.get('/api/health', async (req, res) => {
  const db = await getDbDiagnostics();
  res.json({
    status: 'online',
    service: 'CodeLABS Apply Management Gateway',
    timestamp: new Date().toISOString(),
    db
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

// Verify management password
app.post('/api/manage/auth', requireManagementAuth, (req, res) => {
  res.json({ success: true, message: 'Authenticated' });
});

// Update active cohort config from /manage
app.put('/api/manage/config', requireManagementAuth, async (req, res) => {
  try {
    const { cohortName, tallyFormId, intakesOpen } = req.body || {};
    const result = await saveActiveCohortConfig({ cohortName, tallyFormId, intakesOpen });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message || 'Failed to update cohort configuration.'
    });
  }
});

// Reset cohort config to Vercel env defaults
app.delete('/api/manage/config', requireManagementAuth, async (req, res) => {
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

// DB Diagnostics & Cache Reset
app.get('/api/manage/db-status', requireManagementAuth, async (req, res) => {
  const db = await getDbDiagnostics();
  res.json({ success: true, db });
});

app.post('/api/manage/db-reset', requireManagementAuth, async (req, res) => {
  try {
    const db = await resetDbCache();
    res.json({ success: true, db });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Fetch all Tally submissions + review statuses + stats (scoped to active or requested formId)
app.get('/api/manage/submissions', requireManagementAuth, async (req, res) => {
  try {
    const { formId, activeConfig, questions, submissions: rawSubmissions } =
      await fetchAllTallySubmissions(req.query.formId);

    const { statuses, storageMode } = await getAllStatuses(formId);

    const { orderedQuestions, normalized } = normalizeSubmissions(
      questions,
      rawSubmissions,
      statuses
    );
    const stats = buildStats(orderedQuestions, normalized);

    res.json({
      success: true,
      formId,
      cohortConfig: activeConfig,
      storageMode,
      questions: orderedQuestions,
      submissions: normalized,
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

// Update candidate shortlist/selection status & optional reviewer note
app.patch('/api/manage/status', requireManagementAuth, async (req, res) => {
  try {
    const { submissionId, status, note, formId: bodyFormId } = req.body || {};
    if (!submissionId) {
      return res.status(400).json({ success: false, message: 'submissionId is required.' });
    }
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${ALLOWED_STATUSES.join(', ')}`
      });
    }

    const activeConfig = await getActiveCohortConfig(getEnvCohortDefaults());
    const targetFormId = cleanEnv(bodyFormId) || activeConfig.tallyFormId;
    const cohortSlug = slugifyCohort(activeConfig.cohortName);

    const result = await setCandidateStatus(targetFormId, cohortSlug, submissionId, status, note);
    res.json({
      success: true,
      formId: targetFormId,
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

// Export CSV with all Tally fields + review status + notes
app.get('/api/manage/export', requireManagementAuth, async (req, res) => {
  try {
    const { formId, activeConfig, questions, submissions: rawSubmissions } =
      await fetchAllTallySubmissions(req.query.formId);

    const { statuses } = await getAllStatuses(formId);

    const { orderedQuestions, normalized } = normalizeSubmissions(
      questions,
      rawSubmissions,
      statuses
    );

    const headers = [
      'Submission ID',
      'Cohort',
      'Submitted At',
      'Review Status',
      'Reviewer Note',
      ...orderedQuestions.map((q) => q.title)
    ];

    const rows = normalized.map((sub) => {
      const answerMap = new Map(sub.answers.map((a) => [a.questionId, a.value]));
      return [
        escapeCsvCell(sub.id),
        escapeCsvCell(activeConfig.cohortName),
        escapeCsvCell(sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : ''),
        escapeCsvCell(sub.status),
        escapeCsvCell(sub.note),
        ...orderedQuestions.map((q) => escapeCsvCell(answerMap.get(q.id) || ''))
      ].join(',');
    });

    const slug = slugifyCohort(activeConfig.cohortName) || 'Cohort';
    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="CodeLABS_${slug}_Applicants.csv"`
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

if (require.main === module) {
  const PORT = process.env.PORT || 5001;
  app.listen(PORT, () => {
    console.log(`[CodeLABS Management API] Listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
