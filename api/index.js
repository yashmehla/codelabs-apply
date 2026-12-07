const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const dotenv = require('dotenv');
const { ALLOWED_STATUSES, getAllStatuses, setCandidateStatus } = require('./statusStore');

dotenv.config();

const app = express();
const DEFAULT_FORM_ID = 'e5aP7o';
const TALLY_API_BASE = 'https://api.tally.so';

app.use(
  cors({
    origin: (origin, callback) => callback(null, true),
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-management-key']
  })
);
app.use(express.json({ limit: '2mb' }));

function cleanEnv(val) {
  return (val || '').trim().replace(/^["']|["']$/g, '');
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

async function fetchAllTallySubmissions() {
  const apiKey = cleanEnv(process.env.TALLY_API_KEY);
  if (!apiKey) {
    const err = new Error('Server misconfiguration: TALLY_API_KEY environment variable is not set.');
    err.statusCode = 500;
    throw err;
  }

  const formId = cleanEnv(process.env.TALLY_FORM_ID) || DEFAULT_FORM_ID;
  const allSubmissions = [];
  let questions = [];
  let totalMeta = null;
  let page = 1;
  let hasMore = true;

  // Cap at 30 pages (up to 3,000 submissions) to guard against runaway pagination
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
      totalMeta = data.totalNumberOfSubmissionsPerFilter || null;
    }

    if (Array.isArray(data.submissions)) {
      allSubmissions.push(...data.submissions);
    }

    hasMore = Boolean(data.hasMore);
    page += 1;
  }

  return { formId, questions, submissions: allSubmissions, totalMeta };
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

      // Merge multiple response entries for the same question if Tally splits them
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

  // Sort newest first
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

      // Split comma-separated multi-select values if applicable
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
      (counts.size >= 2 && counts.size <= 10 && answeredCount >= 2 && !/name|email|phone|roll|github|linkedin|link|url|why|sop|purpose/i.test(q.title));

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
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    service: 'CodeLABS Apply Management Gateway',
    timestamp: new Date().toISOString()
  });
});

// Verify management password
app.post('/api/manage/auth', requireManagementAuth, (req, res) => {
  res.json({ success: true, message: 'Authenticated' });
});

// Fetch all Tally submissions + review statuses + stats
app.get('/api/manage/submissions', requireManagementAuth, async (req, res) => {
  try {
    const [{ formId, questions, submissions: rawSubmissions }, { statuses, storageMode }] =
      await Promise.all([fetchAllTallySubmissions(), getAllStatuses()]);

    const { orderedQuestions, normalized } = normalizeSubmissions(
      questions,
      rawSubmissions,
      statuses
    );
    const stats = buildStats(orderedQuestions, normalized);

    res.json({
      success: true,
      formId,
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
    const { submissionId, status, note } = req.body || {};
    if (!submissionId) {
      return res.status(400).json({ success: false, message: 'submissionId is required.' });
    }
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${ALLOWED_STATUSES.join(', ')}`
      });
    }

    const result = await setCandidateStatus(submissionId, status, note);
    res.json({
      success: true,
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
    const [{ questions, submissions: rawSubmissions }, { statuses }] = await Promise.all([
      fetchAllTallySubmissions(),
      getAllStatuses()
    ]);

    const { orderedQuestions, normalized } = normalizeSubmissions(
      questions,
      rawSubmissions,
      statuses
    );

    const headers = [
      'Submission ID',
      'Submitted At',
      'Review Status',
      'Reviewer Note',
      ...orderedQuestions.map((q) => q.title)
    ];

    const rows = normalized.map((sub) => {
      const answerMap = new Map(sub.answers.map((a) => [a.questionId, a.value]));
      return [
        escapeCsvCell(sub.id),
        escapeCsvCell(sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : ''),
        escapeCsvCell(sub.status),
        escapeCsvCell(sub.note),
        ...orderedQuestions.map((q) => escapeCsvCell(answerMap.get(q.id) || ''))
      ].join(',');
    });

    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="CodeLABS_Winter2K27_Applicants.csv"'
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
