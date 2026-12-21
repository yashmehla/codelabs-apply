const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { parseIstDate, normalizeIstIso } = require('./istTime');

const ALLOWED_STATUSES = [
  'pending',
  'shortlisted',
  'not_shortlisted',
  'shortlist_confirmed',
  'selected',
  'not_selected'
];

const STAFF_ROLES = ['hiring_team', 'admin'];
const LEGACY_FALL_2026_FORM_ID = 'fall-2k26-phase2';
const LEGACY_INTERVIEW_SENT_AT = '2026-12-20T13:14:00.000Z';

function withLegacyInviteDefault(formId, emailLogs) {
  const logs = Array.isArray(emailLogs) ? [...emailLogs] : [];
  if (
    formId === LEGACY_FALL_2026_FORM_ID &&
    !logs.some((entry) => entry && entry.emailType === 'interview_invite')
  ) {
    logs.unshift({
      emailType: 'interview_invite',
      resendId: 'legacy-sent',
      includeNote: false,
      sentAt: LEGACY_INTERVIEW_SENT_AT
    });
  }
  return logs;
}

const TMP_FILE = path.join('/tmp', 'codelabs-hiring-store-v2.json');

if (!global.__codelabsMongoCache) {
  global.__codelabsMongoCache = { conn: null, promise: null, lastError: null };
}

let memoryStore = {
  reviews: {}, // key: `${formId}:${submissionId}`
  config: null
};

let mongooseModule = null;
let HiringReviewModel = null;
let HiringConfigModel = null;
let HiringUserModel = null;
let HiringLegacyCandidateModel = null;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (!password || !storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const expectedBuf = Buffer.from(keyHex, 'hex');
  const actualBuf = crypto.scryptSync(String(password), salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function cleanEnv(val) {
  return (val || '').trim().replace(/^["']|["']$/g, '');
}

function loadTmpStore() {
  try {
    if (fs.existsSync(TMP_FILE)) {
      const raw = fs.readFileSync(TMP_FILE, 'utf8');
      const parsed = JSON.parse(raw || '{}');
      memoryStore = {
        reviews: parsed.reviews || {},
        config: parsed.config || null
      };
    }
  } catch (err) {
    console.warn('[statusStore] Failed to read /tmp fallback:', err.message);
  }
  return memoryStore;
}

function saveTmpStore(next) {
  memoryStore = next;
  try {
    fs.writeFileSync(TMP_FILE, JSON.stringify(next, null, 2), 'utf8');
  } catch (err) {
    console.warn('[statusStore] Failed to write /tmp fallback:', err.message);
  }
}

async function connectMongo() {
  const uri = cleanEnv(process.env.MONGODB_URI);
  if (!uri) return null;

  if (!mongooseModule) {
    mongooseModule = require('mongoose');
  }

  const cache = global.__codelabsMongoCache;

  if (cache.conn && mongooseModule.connection.readyState === 1) {
    return mongooseModule;
  }

  if (!cache.promise) {
    cache.lastError = null;
    cache.promise = mongooseModule
      .connect(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 30000,
        bufferCommands: false
      })
      .then((instance) => {
        cache.conn = instance;
        return instance;
      })
      .catch((err) => {
        cache.promise = null;
        cache.conn = null;
        cache.lastError = err.message;
        throw err;
      });
  }

  await cache.promise;
  return mongooseModule;
}

async function getModels() {
  const m = await connectMongo();
  if (!m) return null;

  if (!HiringReviewModel) {
    const reviewSchema = new m.Schema(
      {
        formId: { type: String, required: true, index: true },
        cohortSlug: { type: String, default: '' },
        submissionId: { type: String, required: true, index: true },
        status: {
          type: String,
          enum: ALLOWED_STATUSES,
          default: 'pending'
        },
        note: { type: String, default: '', maxlength: 2000 },
        reviewedBy: { type: String, default: '' },
        history: {
          type: [
            {
              status: String,
              note: String,
              by: String,
              role: String,
              at: Date
            }
          ],
          default: []
        },
        emailLogs: {
          type: [
            {
              emailType: String,
              to: String,
              resendId: String,
              includeNote: Boolean,
              sentAt: Date
            }
          ],
          default: []
        },
        attendance: {
          present: { type: Boolean, default: false },
          tokenNumber: { type: Number, default: null },
          markedAt: { type: Date, default: null },
          markedBy: { type: String, default: '' }
        },
        updatedAt: { type: Date, default: Date.now }
      },
      { collection: 'hiring_reviews' }
    );
    reviewSchema.index({ formId: 1, submissionId: 1 }, { unique: true });

    HiringReviewModel =
      m.models.HiringReview || m.model('HiringReview', reviewSchema);
  }

  if (!HiringConfigModel) {
    const configSchema = new m.Schema(
      {
        _id: { type: String, required: true },
        cohortName: { type: String, required: true },
        tallyFormId: { type: String, required: true },
        intakesOpen: { type: Boolean, default: true },
        intakeStartAt: { type: String, default: '' },
        intakeEndAt: { type: String, default: '' },
        selectionUnlockAt: { type: String, default: '' },
        interviewDate: { type: String, default: '' },
        interviewTime: { type: String, default: '' },
        interviewVenue: { type: String, default: '' },
        interviewCustomMessage: { type: String, default: '' },
        updatedAt: { type: Date, default: Date.now }
      },
      { collection: 'hiring_configs' }
    );

    HiringConfigModel =
      m.models.HiringConfig || m.model('HiringConfig', configSchema);
  }

  if (!HiringLegacyCandidateModel) {
    const legacySchema = new m.Schema(
      {
        formId: { type: String, required: true, index: true },
        submissionId: { type: String, required: true, index: true },
        serialNo: { type: String, default: '' },
        name: { type: String, default: '' },
        rollNo: { type: String, default: '' },
        phone: { type: String, default: '' },
        email: { type: String, default: '' },
        year: { type: String, default: '' },
        domain: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now }
      },
      { collection: 'hiring_legacy_candidates' }
    );
    legacySchema.index({ formId: 1, submissionId: 1 }, { unique: true });

    HiringLegacyCandidateModel =
      m.models.HiringLegacyCandidate || m.model('HiringLegacyCandidate', legacySchema);
  }

  if (!HiringUserModel) {
    const userSchema = new m.Schema(
      {
        userId: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
        displayName: { type: String, default: '', trim: true },
        role: { type: String, enum: STAFF_ROLES, default: 'hiring_team' },
        passwordHash: { type: String, required: true },
        scopeType: { type: String, enum: ['all', 'domains'], default: 'all' },
        allowedDomains: { type: [String], default: [] },
        active: { type: Boolean, default: true },
        createdAt: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now }
      },
      { collection: 'hiring_users' }
    );

    HiringUserModel =
      m.models.HiringUser || m.model('HiringUser', userSchema);
  }

  return { HiringReviewModel, HiringConfigModel, HiringUserModel, HiringLegacyCandidateModel, mongoose: m };
}

/**
 * Retrieve all saved candidate review statuses for a given Tally formId.
 */
async function getAllStatuses(formId) {
  try {
    const models = await getModels();
    if (models) {
      const docs = await models.HiringReviewModel.find({ formId }).lean();
      const map = {};
      for (const doc of docs) {
        map[doc.submissionId] = {
          status: ALLOWED_STATUSES.includes(doc.status) ? doc.status : 'pending',
          note: doc.note || '',
          reviewedBy: doc.reviewedBy || '',
          history: Array.isArray(doc.history) ? doc.history : [],
          emailLogs: withLegacyInviteDefault(formId, doc.emailLogs),
          attendance: doc.attendance
            ? {
                present: Boolean(doc.attendance.present),
                tokenNumber: typeof doc.attendance.tokenNumber === 'number' ? doc.attendance.tokenNumber : null,
                markedAt: doc.attendance.markedAt ? new Date(doc.attendance.markedAt).toISOString() : null,
                markedBy: doc.attendance.markedBy || ''
              }
            : { present: false, tokenNumber: null, markedAt: null, markedBy: '' },
          updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null
        };
      }
      return { statuses: map, storageMode: 'mongodb' };
    }
  } catch (err) {
    console.warn('[statusStore] MongoDB read failed, using ephemeral fallback:', err.message);
  }

  const tmp = loadTmpStore();
  const map = {};
  const prefix = `${formId}:`;
  for (const [key, val] of Object.entries(tmp.reviews || {})) {
    if (key.startsWith(prefix)) {
      const rec = val || {};
      map[key.slice(prefix.length)] = {
        ...rec,
        emailLogs: withLegacyInviteDefault(formId, rec.emailLogs)
      };
    }
  }
  return { statuses: map, storageMode: 'ephemeral' };
}

/**
 * Update (upsert) a candidate's review status and/or note scoped to formId.
 */
async function setCandidateStatus(formId, cohortSlug, submissionId, status, note, reviewedBy, reviewerRole) {
  if (!formId || typeof formId !== 'string') {
    throw new Error('Invalid formId.');
  }
  if (!submissionId || typeof submissionId !== 'string') {
    throw new Error('Invalid submissionId.');
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    throw new Error(`Invalid status. Must be one of: ${ALLOWED_STATUSES.join(', ')}`);
  }

  const cleanNote = typeof note === 'string' ? note.trim().slice(0, 2000) : '';
  const now = new Date();
  const historyEntry = {
    status,
    note: cleanNote,
    by: reviewedBy || 'unknown',
    role: reviewerRole || '',
    at: now
  };

  const models = await getModels();
  if (models) {
    const update = {
      status,
      cohortSlug: cohortSlug || '',
      reviewedBy: reviewedBy || '',
      updatedAt: now
    };
    if (cleanNote) {
      update.note = cleanNote;
    }

    const doc = await models.HiringReviewModel.findOneAndUpdate(
      { formId, submissionId },
      {
        $set: update,
        $push: { history: historyEntry },
        $setOnInsert: { formId, submissionId }
      },
      { upsert: true, new: true, lean: true }
    );

    return {
      record: {
        submissionId: doc.submissionId,
        status: doc.status,
        note: doc.note || '',
        reviewedBy: doc.reviewedBy || '',
        history: Array.isArray(doc.history) ? doc.history : [],
        emailLogs: Array.isArray(doc.emailLogs) ? doc.emailLogs : [],
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : now.toISOString()
      },
      storageMode: 'mongodb'
    };
  }

  const tmp = loadTmpStore();
  const key = `${formId}:${submissionId}`;
  const prev = (tmp.reviews && tmp.reviews[key]) || {};
  const prevHistory = Array.isArray(prev.history) ? prev.history : [];
  const prevEmailLogs = Array.isArray(prev.emailLogs) ? prev.emailLogs : [];
  const nextRecord = {
    status,
    note: cleanNote || prev.note || '',
    reviewedBy: reviewedBy || prev.reviewedBy || '',
    history: [...prevHistory, { ...historyEntry, at: now.toISOString() }],
    emailLogs: prevEmailLogs,
    updatedAt: now.toISOString()
  };
  tmp.reviews = tmp.reviews || {};
  tmp.reviews[key] = nextRecord;
  saveTmpStore(tmp);

  return {
    record: { submissionId, ...nextRecord },
    storageMode: 'ephemeral'
  };
}

/**
 * Get a single candidate's current review status record.
 */
async function getCandidateReview(formId, submissionId) {
  try {
    const models = await getModels();
    if (models) {
      const doc = await models.HiringReviewModel.findOne({ formId, submissionId }).lean();
      return doc
        ? {
            status: doc.status || 'pending',
            note: doc.note || '',
            attendance: doc.attendance || { present: false, markedAt: null, markedBy: '' }
          }
        : { status: 'pending', note: '', attendance: { present: false, markedAt: null, markedBy: '' } };
    }
  } catch (err) {
    console.warn('[statusStore] getCandidateReview failed:', err.message);
  }
  const tmp = loadTmpStore();
  const rec = (tmp.reviews || {})[`${formId}:${submissionId}`];
  return rec
    ? {
        status: rec.status || 'pending',
        note: rec.note || '',
        attendance: rec.attendance || { present: false, markedAt: null, markedBy: '' }
      }
    : { status: 'pending', note: '', attendance: { present: false, markedAt: null, markedBy: '' } };
}

/**
 * Get active cohort config (MongoDB override -> env defaults).
 */
async function getActiveCohortConfig(envDefaults) {
  try {
    const models = await getModels();
    if (models) {
      const doc = await models.HiringConfigModel.findById('active').lean();
      if (doc) {
        return {
          cohortName: doc.cohortName || envDefaults.cohortName,
          tallyFormId: doc.tallyFormId || envDefaults.tallyFormId,
          intakesOpen: typeof doc.intakesOpen === 'boolean' ? doc.intakesOpen : envDefaults.intakesOpen,
          intakeStartAt: doc.intakeStartAt !== undefined ? normalizeIstIso(doc.intakeStartAt) : normalizeIstIso(envDefaults.intakeStartAt),
          intakeEndAt: doc.intakeEndAt !== undefined ? normalizeIstIso(doc.intakeEndAt) : normalizeIstIso(envDefaults.intakeEndAt),
          selectionUnlockAt: doc.selectionUnlockAt !== undefined ? normalizeIstIso(doc.selectionUnlockAt) : normalizeIstIso(envDefaults.selectionUnlockAt),
          interviewDate: doc.interviewDate || '',
          interviewTime: doc.interviewTime || '',
          interviewVenue: doc.interviewVenue || '',
          interviewCustomMessage: doc.interviewCustomMessage || '',
          source: 'mongodb'
        };
      }
    }
  } catch (err) {
    console.warn('[statusStore] Config read failed, using env defaults:', err.message);
  }

  const tmp = loadTmpStore();
  if (!cleanEnv(process.env.MONGODB_URI) && tmp.config) {
    return {
      ...envDefaults,
      ...tmp.config,
      source: 'ephemeral'
    };
  }

  return {
    ...envDefaults,
    source: 'env'
  };
}

/**
 * Save active cohort config (persists in MongoDB or /tmp fallback).
 */
async function saveActiveCohortConfig({ cohortName, tallyFormId, intakesOpen, intakeStartAt, intakeEndAt, selectionUnlockAt }) {
  const cleanName = String(cohortName || '').trim().slice(0, 60);
  const cleanFormId = String(tallyFormId || '').trim().slice(0, 40);
  if (!cleanName || !cleanFormId) {
    throw new Error('Cohort Name and Tally Form ID are required.');
  }
  const openBool = Boolean(intakesOpen);
  let cleanStart = '';
  if (intakeStartAt && String(intakeStartAt).trim()) {
    const parsedStart = parseIstDate(intakeStartAt);
    if (!parsedStart) {
      throw new Error('Invalid Application Start Date.');
    }
    cleanStart = parsedStart.toISOString();
  }
  let cleanEnd = '';
  if (intakeEndAt && String(intakeEndAt).trim()) {
    const parsedEnd = parseIstDate(intakeEndAt);
    if (!parsedEnd) {
      throw new Error('Invalid Application Close Date.');
    }
    cleanEnd = parsedEnd.toISOString();
  }
  let cleanUnlock = '';
  if (selectionUnlockAt && String(selectionUnlockAt).trim()) {
    const parsed = parseIstDate(selectionUnlockAt);
    if (!parsed) {
      throw new Error('Invalid Selection Unlock Date.');
    }
    cleanUnlock = parsed.toISOString();
  }
  const now = new Date();

  const models = await getModels();
  if (models) {
    const doc = await models.HiringConfigModel.findByIdAndUpdate(
      'active',
      {
        $set: {
          cohortName: cleanName,
          tallyFormId: cleanFormId,
          intakesOpen: openBool,
          intakeStartAt: cleanStart,
          intakeEndAt: cleanEnd,
          selectionUnlockAt: cleanUnlock,
          updatedAt: now
        }
      },
      { upsert: true, new: true, lean: true }
    );
    return {
      config: {
        cohortName: doc.cohortName,
        tallyFormId: doc.tallyFormId,
        intakesOpen: doc.intakesOpen,
        intakeStartAt: doc.intakeStartAt || '',
        intakeEndAt: doc.intakeEndAt || '',
        selectionUnlockAt: doc.selectionUnlockAt || '',
        interviewDate: doc.interviewDate || '',
        interviewTime: doc.interviewTime || '',
        interviewVenue: doc.interviewVenue || '',
        interviewCustomMessage: doc.interviewCustomMessage || '',
        source: 'mongodb'
      }
    };
  }

  const tmp = loadTmpStore();
  tmp.config = {
    cohortName: cleanName,
    tallyFormId: cleanFormId,
    intakesOpen: openBool,
    intakeStartAt: cleanStart,
    intakeEndAt: cleanEnd,
    selectionUnlockAt: cleanUnlock,
    updatedAt: now.toISOString()
  };
  saveTmpStore(tmp);
  return {
    config: {
      cohortName: cleanName,
      tallyFormId: cleanFormId,
      intakesOpen: openBool,
      intakeStartAt: cleanStart,
      intakeEndAt: cleanEnd,
      selectionUnlockAt: cleanUnlock,
      source: 'ephemeral'
    }
  };
}

/**
 * Clear saved MongoDB cohort override so portal reverts to Vercel env defaults.
 */
async function resetCohortConfigToEnv(envDefaults) {
  const models = await getModels();
  if (models) {
    await models.HiringConfigModel.deleteOne({ _id: 'active' });
  }
  const tmp = loadTmpStore();
  tmp.config = null;
  saveTmpStore(tmp);
  return {
    config: {
      ...envDefaults,
      source: 'env'
    }
  };
}

/**
 * Diagnostics for DB connection & cache reset.
 */
async function getDbDiagnostics() {
  const hasUri = Boolean(cleanEnv(process.env.MONGODB_URI));
  if (!hasUri) {
    return { configured: false, connected: false, storageMode: 'ephemeral' };
  }
  try {
    const models = await getModels();
    const conn = models.mongoose.connection;
    return {
      configured: true,
      connected: conn.readyState === 1,
      storageMode: 'mongodb',
      dbName: conn.name || '',
      host: conn.host || ''
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      storageMode: 'ephemeral',
      error: err.message
    };
  }
}

async function resetDbCache() {
  const cache = global.__codelabsMongoCache;
  if (mongooseModule && mongooseModule.connection && mongooseModule.connection.readyState !== 0) {
    try {
      await mongooseModule.disconnect();
    } catch {
      // ignore disconnect errors
    }
  }
  cache.conn = null;
  cache.promise = null;
  cache.lastError = null;
  HiringReviewModel = null;
  HiringConfigModel = null;
  HiringUserModel = null;
  return getDbDiagnostics();
}

function sanitizeUserDoc(doc) {
  return {
    userId: doc.userId,
    displayName: doc.displayName || doc.userId,
    role: doc.role,
    scopeType: doc.scopeType || 'all',
    allowedDomains: Array.isArray(doc.allowedDomains) ? doc.allowedDomains : [],
    active: doc.active !== false,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null
  };
}

async function listStaffUsers() {
  const models = await getModels();
  if (!models) {
    throw new Error('MONGODB_URI is required to manage staff accounts.');
  }
  const docs = await models.HiringUserModel.find({}).sort({ createdAt: -1 }).lean();
  return docs.map(sanitizeUserDoc);
}

async function getStaffUser(userId) {
  const cleanId = String(userId || '').trim().toLowerCase();
  if (!cleanId) return null;
  const models = await getModels();
  if (!models) return null;
  const doc = await models.HiringUserModel.findOne({ userId: cleanId }).lean();
  return doc ? sanitizeUserDoc(doc) : null;
}

async function authenticateStaffUser(userId, password) {
  const cleanId = String(userId || '').trim().toLowerCase();
  if (!cleanId || !password) return null;
  const models = await getModels();
  if (!models) return null;
  const doc = await models.HiringUserModel.findOne({ userId: cleanId }).lean();
  if (!doc || doc.active === false) return null;
  if (!verifyPassword(password, doc.passwordHash)) return null;
  return sanitizeUserDoc(doc);
}

async function createStaffUser({ userId, displayName, password, role, scopeType, allowedDomains }) {
  const models = await getModels();
  if (!models) {
    throw new Error('MONGODB_URI is required to create staff accounts.');
  }
  const cleanId = String(userId || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{2,40}$/.test(cleanId) || cleanId === 'admin') {
    throw new Error('User ID must be 2–40 chars (letters, numbers, ., _, -) and cannot be "admin".');
  }
  if (!password || String(password).length < 4) {
    throw new Error('Password must be at least 4 characters.');
  }
  const cleanRole = STAFF_ROLES.includes(role) ? role : 'hiring_team';
  const cleanScope = cleanRole === 'admin' ? 'all' : scopeType === 'domains' ? 'domains' : 'all';
  const cleanDomains = Array.isArray(allowedDomains)
    ? allowedDomains.map((d) => String(d).trim()).filter(Boolean)
    : [];

  const existing = await models.HiringUserModel.findOne({ userId: cleanId }).lean();
  if (existing) {
    throw new Error(`Staff user "${cleanId}" already exists.`);
  }

  const doc = await models.HiringUserModel.create({
    userId: cleanId,
    displayName: String(displayName || cleanId).trim().slice(0, 80),
    role: cleanRole,
    passwordHash: hashPassword(password),
    scopeType: cleanScope,
    allowedDomains: cleanScope === 'domains' ? cleanDomains : [],
    active: true
  });

  return sanitizeUserDoc(doc.toObject());
}

async function updateStaffUser(userId, updates) {
  const models = await getModels();
  if (!models) {
    throw new Error('MONGODB_URI is required to update staff accounts.');
  }
  const cleanId = String(userId || '').trim().toLowerCase();
  const patch = { updatedAt: new Date() };

  if (updates.displayName !== undefined) {
    patch.displayName = String(updates.displayName).trim().slice(0, 80);
  }
  if (updates.role !== undefined && STAFF_ROLES.includes(updates.role)) {
    patch.role = updates.role;
    if (updates.role === 'admin') {
      patch.scopeType = 'all';
      patch.allowedDomains = [];
    }
  }
  if (updates.scopeType !== undefined && patch.role !== 'admin') {
    patch.scopeType = updates.scopeType === 'domains' ? 'domains' : 'all';
  }
  if (updates.allowedDomains !== undefined && patch.role !== 'admin') {
    patch.allowedDomains = Array.isArray(updates.allowedDomains)
      ? updates.allowedDomains.map((d) => String(d).trim()).filter(Boolean)
      : [];
  }
  if (updates.active !== undefined) {
    patch.active = Boolean(updates.active);
  }
  if (updates.password && String(updates.password).length >= 4) {
    patch.passwordHash = hashPassword(updates.password);
  }

  const doc = await models.HiringUserModel.findOneAndUpdate(
    { userId: cleanId },
    { $set: patch },
    { new: true, lean: true }
  );
  if (!doc) {
    throw new Error(`Staff user "${cleanId}" not found.`);
  }
  return sanitizeUserDoc(doc);
}

async function deleteStaffUser(userId) {
  const models = await getModels();
  if (!models) {
    throw new Error('MONGODB_URI is required to delete staff accounts.');
  }
  const cleanId = String(userId || '').trim().toLowerCase();
  const res = await models.HiringUserModel.deleteOne({ userId: cleanId });
  if (res.deletedCount === 0) {
    throw new Error(`Staff user "${cleanId}" not found.`);
  }
  return { deleted: true, userId: cleanId };
}

async function recordCandidateEmailLog(formId, cohortSlug, submissionId, { emailType, to, resendId, includeNote }) {
  if (!formId || !submissionId || !emailType) return null;
  const now = new Date();
  const entry = {
    emailType: String(emailType),
    to: String(to || ''),
    resendId: String(resendId || ''),
    includeNote: Boolean(includeNote),
    sentAt: now
  };

  const models = await getModels();
  if (models) {
    const doc = await models.HiringReviewModel.findOneAndUpdate(
      { formId, submissionId },
      {
        $push: { emailLogs: entry },
        $setOnInsert: { formId, submissionId, cohortSlug: cohortSlug || '', status: 'pending', updatedAt: now }
      },
      { upsert: true, new: true, lean: true }
    );
    return {
      submissionId: doc.submissionId,
      status: doc.status,
      note: doc.note || '',
      reviewedBy: doc.reviewedBy || '',
      history: Array.isArray(doc.history) ? doc.history : [],
      emailLogs: Array.isArray(doc.emailLogs) ? doc.emailLogs : [],
      updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : now.toISOString()
    };
  }

  const tmp = loadTmpStore();
  const key = `${formId}:${submissionId}`;
  const prev = (tmp.reviews && tmp.reviews[key]) || { status: 'pending', note: '', reviewedBy: '', history: [] };
  const prevEmailLogs = Array.isArray(prev.emailLogs) ? prev.emailLogs : [];
  const nextRecord = {
    ...prev,
    emailLogs: [...prevEmailLogs, { ...entry, sentAt: now.toISOString() }]
  };
  tmp.reviews = tmp.reviews || {};
  tmp.reviews[key] = nextRecord;
  saveTmpStore(tmp);
  return { submissionId, ...nextRecord };
}

async function saveInterviewDefaults({ interviewDate, interviewTime, interviewVenue, interviewCustomMessage }, envDefaults = {}) {
  const cleanDate = String(interviewDate || '').trim().slice(0, 120);
  const cleanTime = String(interviewTime || '').trim().slice(0, 120);
  const cleanVenue = String(interviewVenue || '').trim().slice(0, 240);
  const cleanMsg = String(interviewCustomMessage || '').trim().slice(0, 2000);
  const now = new Date();

  const models = await getModels();
  if (models) {
    const existing = await models.HiringConfigModel.findById('active').lean();
    const doc = await models.HiringConfigModel.findByIdAndUpdate(
      'active',
      {
        $set: {
          interviewDate: cleanDate,
          interviewTime: cleanTime,
          interviewVenue: cleanVenue,
          interviewCustomMessage: cleanMsg,
          updatedAt: now
        },
        $setOnInsert: {
          cohortName: (existing && existing.cohortName) || envDefaults.cohortName || 'Winter 2K27',
          tallyFormId: (existing && existing.tallyFormId) || envDefaults.tallyFormId || 'e5aP7o',
          intakesOpen: typeof envDefaults.intakesOpen === 'boolean' ? envDefaults.intakesOpen : true,
          intakeStartAt: envDefaults.intakeStartAt || '',
          intakeEndAt: envDefaults.intakeEndAt || '',
          selectionUnlockAt: envDefaults.selectionUnlockAt || ''
        }
      },
      { upsert: true, new: true, lean: true }
    );
    return {
      config: {
        cohortName: doc.cohortName,
        tallyFormId: doc.tallyFormId,
        intakesOpen: doc.intakesOpen,
        intakeStartAt: doc.intakeStartAt || '',
        intakeEndAt: doc.intakeEndAt || '',
        selectionUnlockAt: doc.selectionUnlockAt || '',
        interviewDate: doc.interviewDate || '',
        interviewTime: doc.interviewTime || '',
        interviewVenue: doc.interviewVenue || '',
        interviewCustomMessage: doc.interviewCustomMessage || '',
        source: 'mongodb'
      }
    };
  }

  const tmp = loadTmpStore();
  tmp.config = {
    ...(envDefaults || {}),
    ...(tmp.config || {}),
    interviewDate: cleanDate,
    interviewTime: cleanTime,
    interviewVenue: cleanVenue,
    interviewCustomMessage: cleanMsg,
    updatedAt: now.toISOString()
  };
  saveTmpStore(tmp);
  return { config: { ...tmp.config, source: 'ephemeral' } };
}

async function markCandidateAttendance(formId, cohortSlug, submissionId, present, markedBy) {
  if (!formId || !submissionId) {
    throw new Error('formId and submissionId are required.');
  }
  const now = new Date();
  const isPresent = Boolean(present);

  const models = await getModels();
  if (models) {
    const existing = await models.HiringReviewModel.findOne({ formId, submissionId }).lean();
    if (isPresent && existing?.attendance?.present && typeof existing.attendance.tokenNumber === 'number') {
      return {
        record: {
          submissionId: existing.submissionId,
          status: existing.status || 'pending',
          note: existing.note || '',
          reviewedBy: existing.reviewedBy || '',
          history: Array.isArray(existing.history) ? existing.history : [],
          emailLogs: Array.isArray(existing.emailLogs) ? existing.emailLogs : [],
          attendance: {
            present: true,
            tokenNumber: existing.attendance.tokenNumber,
            markedAt: existing.attendance.markedAt ? new Date(existing.attendance.markedAt).toISOString() : now.toISOString(),
            markedBy: existing.attendance.markedBy || ''
          },
          updatedAt: existing.updatedAt ? new Date(existing.updatedAt).toISOString() : now.toISOString()
        },
        storageMode: 'mongodb'
      };
    }

    let tokenNumber = null;
    if (isPresent) {
      const topDoc = await models.HiringReviewModel.findOne({
        formId,
        'attendance.tokenNumber': { $gt: 0 }
      })
        .sort({ 'attendance.tokenNumber': -1 })
        .select('attendance.tokenNumber')
        .lean();
      tokenNumber = ((topDoc && topDoc.attendance && topDoc.attendance.tokenNumber) || 0) + 1;
    }

    const nextAttendance = {
      present: isPresent,
      tokenNumber,
      markedAt: isPresent ? now : null,
      markedBy: isPresent ? String(markedBy || 'unknown') : ''
    };

    const doc = await models.HiringReviewModel.findOneAndUpdate(
      { formId, submissionId },
      {
        $set: {
          attendance: nextAttendance,
          updatedAt: now
        },
        $setOnInsert: { formId, submissionId, cohortSlug: cohortSlug || '', status: 'pending' }
      },
      { upsert: true, new: true, lean: true }
    );
    return {
      record: {
        submissionId: doc.submissionId,
        status: doc.status || 'pending',
        note: doc.note || '',
        reviewedBy: doc.reviewedBy || '',
        history: Array.isArray(doc.history) ? doc.history : [],
        emailLogs: Array.isArray(doc.emailLogs) ? doc.emailLogs : [],
        attendance: {
          present: Boolean(doc.attendance?.present),
          tokenNumber: typeof doc.attendance?.tokenNumber === 'number' ? doc.attendance.tokenNumber : null,
          markedAt: doc.attendance?.markedAt ? new Date(doc.attendance.markedAt).toISOString() : null,
          markedBy: doc.attendance?.markedBy || ''
        },
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : now.toISOString()
      },
      storageMode: 'mongodb'
    };
  }

  const tmp = loadTmpStore();
  const key = `${formId}:${submissionId}`;
  const prev = (tmp.reviews && tmp.reviews[key]) || { status: 'pending', note: '', reviewedBy: '', history: [], emailLogs: [] };
  if (isPresent && prev.attendance?.present && typeof prev.attendance.tokenNumber === 'number') {
    return { record: { submissionId, ...prev }, storageMode: 'ephemeral' };
  }

  let tokenNumber = null;
  if (isPresent) {
    const prefix = `${formId}:`;
    let maxToken = 0;
    for (const [k, v] of Object.entries(tmp.reviews || {})) {
      if (k.startsWith(prefix) && typeof v?.attendance?.tokenNumber === 'number') {
        if (v.attendance.tokenNumber > maxToken) maxToken = v.attendance.tokenNumber;
      }
    }
    tokenNumber = maxToken + 1;
  }

  const nextRecord = {
    ...prev,
    attendance: {
      present: isPresent,
      tokenNumber,
      markedAt: isPresent ? now.toISOString() : null,
      markedBy: isPresent ? String(markedBy || 'unknown') : ''
    },
    updatedAt: now.toISOString()
  };
  tmp.reviews = tmp.reviews || {};
  tmp.reviews[key] = nextRecord;
  saveTmpStore(tmp);
  return { record: { submissionId, ...nextRecord }, storageMode: 'ephemeral' };
}

async function getLegacyCandidates(formId) {
  const models = await getModels();
  if (models && models.HiringLegacyCandidateModel) {
    const docs = await models.HiringLegacyCandidateModel.find({ formId }).lean();
    return { candidates: docs, storageMode: 'mongodb' };
  }
  const tmp = loadTmpStore();
  const list = (tmp.legacyCandidates && tmp.legacyCandidates[formId]) || [];
  return { candidates: list, storageMode: 'ephemeral' };
}

async function importLegacyCandidates(formId, rows, defaultStatus = 'shortlist_confirmed') {
  const now = new Date();
  const cleanRows = (Array.isArray(rows) ? rows : [])
    .map((r) => ({
      formId,
      submissionId: String(r.submissionId || '').trim(),
      serialNo: String(r.serialNo || '').trim(),
      name: String(r.name || '').trim(),
      rollNo: String(r.rollNo || '').trim(),
      phone: String(r.phone || '').trim(),
      email: String(r.email || '').trim(),
      year: String(r.year || '').trim(),
      domain: String(r.domain || '').trim()
    }))
    .filter((r) => r.submissionId);

  if (cleanRows.length === 0) {
    return { imported: 0, storageMode: 'none' };
  }

  const models = await getModels();
  if (models && models.HiringLegacyCandidateModel) {
    const candidateOps = cleanRows.map((row) => ({
      updateOne: {
        filter: { formId, submissionId: row.submissionId },
        update: {
          $set: {
            serialNo: row.serialNo,
            name: row.name,
            rollNo: row.rollNo,
            phone: row.phone,
            email: row.email,
            year: row.year,
            domain: row.domain
          },
          $setOnInsert: { formId, submissionId: row.submissionId, createdAt: now }
        },
        upsert: true
      }
    }));

    const reviewOps = cleanRows.map((row) => ({
      updateOne: {
        filter: { formId, submissionId: row.submissionId },
        update: {
          $setOnInsert: {
            formId,
            submissionId: row.submissionId,
            cohortSlug: 'fall-2k26',
            status: ALLOWED_STATUSES.includes(defaultStatus) ? defaultStatus : 'shortlist_confirmed',
            note: 'Imported from Fall 2K26 Phase 2 shortlist',
            reviewedBy: 'system',
            history: [
              {
                status: ALLOWED_STATUSES.includes(defaultStatus) ? defaultStatus : 'shortlist_confirmed',
                note: 'Imported from Fall 2K26 Phase 2 shortlist',
                by: 'system',
                role: 'superadmin',
                at: now
              }
            ],
            emailLogs: [
              {
                emailType: 'interview_invite',
                to: row.email,
                resendId: 'legacy-sent',
                includeNote: false,
                sentAt: new Date(LEGACY_INTERVIEW_SENT_AT)
              }
            ],
            updatedAt: now
          }
        },
        upsert: true
      }
    }));

    await Promise.all([
      models.HiringLegacyCandidateModel.bulkWrite(candidateOps, { ordered: false }),
      models.HiringReviewModel.bulkWrite(reviewOps, { ordered: false })
    ]);
    return { imported: cleanRows.length, storageMode: 'mongodb' };
  }

  const tmp = loadTmpStore();
  tmp.legacyCandidates = tmp.legacyCandidates || {};
  tmp.legacyCandidates[formId] = cleanRows;
  tmp.reviews = tmp.reviews || {};
  for (const row of cleanRows) {
    const key = `${formId}:${row.submissionId}`;
    if (!tmp.reviews[key]) {
      tmp.reviews[key] = {
        status: ALLOWED_STATUSES.includes(defaultStatus) ? defaultStatus : 'shortlist_confirmed',
        note: 'Imported from Fall 2K26 Phase 2 shortlist',
        reviewedBy: 'system',
        history: [],
        emailLogs: [],
        attendance: { present: false, tokenNumber: null, markedAt: null, markedBy: '' },
        updatedAt: now.toISOString()
      };
    }
  }
  saveTmpStore(tmp);
  return { imported: cleanRows.length, storageMode: 'ephemeral' };
}

module.exports = {
  ALLOWED_STATUSES,
  STAFF_ROLES,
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
};
