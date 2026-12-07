const fs = require('fs');
const path = require('path');

const ALLOWED_STATUSES = [
  'pending',
  'shortlisted',
  'not_shortlisted',
  'selected',
  'not_selected'
];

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
        updatedAt: { type: Date, default: Date.now }
      },
      { collection: 'hiring_configs' }
    );

    HiringConfigModel =
      m.models.HiringConfig || m.model('HiringConfig', configSchema);
  }

  return { HiringReviewModel, HiringConfigModel, mongoose: m };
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
      map[key.slice(prefix.length)] = val;
    }
  }
  return { statuses: map, storageMode: 'ephemeral' };
}

/**
 * Update (upsert) a candidate's review status and/or note scoped to formId.
 */
async function setCandidateStatus(formId, cohortSlug, submissionId, status, note) {
  if (!formId || typeof formId !== 'string') {
    throw new Error('Invalid formId.');
  }
  if (!submissionId || typeof submissionId !== 'string') {
    throw new Error('Invalid submissionId.');
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    throw new Error(`Invalid status. Must be one of: ${ALLOWED_STATUSES.join(', ')}`);
  }

  const cleanNote = typeof note === 'string' ? note.slice(0, 2000) : undefined;
  const now = new Date();

  const models = await getModels();
  if (models) {
    const update = {
      status,
      cohortSlug: cohortSlug || '',
      updatedAt: now
    };
    if (cleanNote !== undefined) {
      update.note = cleanNote;
    }

    const doc = await models.HiringReviewModel.findOneAndUpdate(
      { formId, submissionId },
      { $set: update, $setOnInsert: { formId, submissionId } },
      { upsert: true, new: true, lean: true }
    );

    return {
      record: {
        submissionId: doc.submissionId,
        status: doc.status,
        note: doc.note || '',
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : now.toISOString()
      },
      storageMode: 'mongodb'
    };
  }

  const tmp = loadTmpStore();
  const key = `${formId}:${submissionId}`;
  const prev = (tmp.reviews && tmp.reviews[key]) || {};
  const nextRecord = {
    status,
    note: cleanNote !== undefined ? cleanNote : prev.note || '',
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
async function saveActiveCohortConfig({ cohortName, tallyFormId, intakesOpen }) {
  const cleanName = String(cohortName || '').trim().slice(0, 60);
  const cleanFormId = String(tallyFormId || '').trim().slice(0, 40);
  if (!cleanName || !cleanFormId) {
    throw new Error('Cohort Name and Tally Form ID are required.');
  }
  const openBool = Boolean(intakesOpen);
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
        source: 'mongodb'
      }
    };
  }

  const tmp = loadTmpStore();
  tmp.config = {
    cohortName: cleanName,
    tallyFormId: cleanFormId,
    intakesOpen: openBool,
    updatedAt: now.toISOString()
  };
  saveTmpStore(tmp);
  return {
    config: {
      cohortName: cleanName,
      tallyFormId: cleanFormId,
      intakesOpen: openBool,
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
  return getDbDiagnostics();
}

module.exports = {
  ALLOWED_STATUSES,
  getAllStatuses,
  setCandidateStatus,
  getActiveCohortConfig,
  saveActiveCohortConfig,
  resetCohortConfigToEnv,
  getDbDiagnostics,
  resetDbCache
};
