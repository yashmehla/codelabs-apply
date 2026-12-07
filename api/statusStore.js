const fs = require('fs');
const path = require('path');

const ALLOWED_STATUSES = [
  'pending',
  'shortlisted',
  'not_shortlisted',
  'selected',
  'not_selected'
];

const TMP_FILE = path.join('/tmp', 'codelabs-manage-statuses.json');
let memoryStatuses = {};
let mongooseModule = null;
let CandidateStatusModel = null;
let cachedConnPromise = null;

function loadTmpStatuses() {
  try {
    if (fs.existsSync(TMP_FILE)) {
      const raw = fs.readFileSync(TMP_FILE, 'utf8');
      memoryStatuses = JSON.parse(raw || '{}');
    }
  } catch (err) {
    console.warn('[statusStore] Failed to read /tmp fallback:', err.message);
  }
  return memoryStatuses;
}

function saveTmpStatuses(map) {
  memoryStatuses = map;
  try {
    fs.writeFileSync(TMP_FILE, JSON.stringify(map, null, 2), 'utf8');
  } catch (err) {
    console.warn('[statusStore] Failed to write /tmp fallback:', err.message);
  }
}

async function getMongoModel() {
  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri) return null;

  if (!mongooseModule) {
    mongooseModule = require('mongoose');
  }

  if (mongooseModule.connection.readyState === 1 && CandidateStatusModel) {
    return CandidateStatusModel;
  }

  if (!cachedConnPromise) {
    cachedConnPromise = mongooseModule
      .connect(uri, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 15000
      })
      .catch((err) => {
        cachedConnPromise = null;
        throw err;
      });
  }

  await cachedConnPromise;

  if (!CandidateStatusModel) {
    const schema = new mongooseModule.Schema(
      {
        submissionId: { type: String, required: true, unique: true, index: true },
        status: {
          type: String,
          enum: ALLOWED_STATUSES,
          default: 'pending'
        },
        note: { type: String, default: '', maxlength: 2000 },
        updatedAt: { type: Date, default: Date.now }
      },
      { collection: 'tally_candidate_statuses' }
    );

    CandidateStatusModel =
      mongooseModule.models.CandidateStatus ||
      mongooseModule.model('CandidateStatus', schema);
  }

  return CandidateStatusModel;
}

/**
 * Retrieve all saved candidate review statuses keyed by submissionId.
 */
async function getAllStatuses() {
  try {
    const model = await getMongoModel();
    if (model) {
      const docs = await model.find({}).lean();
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

  return { statuses: loadTmpStatuses(), storageMode: 'ephemeral' };
}

/**
 * Update (upsert) a candidate's review status and/or note.
 */
async function setCandidateStatus(submissionId, status, note) {
  if (!submissionId || typeof submissionId !== 'string') {
    throw new Error('Invalid submissionId.');
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    throw new Error(`Invalid status. Must be one of: ${ALLOWED_STATUSES.join(', ')}`);
  }

  const cleanNote = typeof note === 'string' ? note.slice(0, 2000) : undefined;
  const now = new Date();

  const model = await getMongoModel();
  if (model) {
    const update = {
      status,
      updatedAt: now
    };
    if (cleanNote !== undefined) {
      update.note = cleanNote;
    }

    const doc = await model
      .findOneAndUpdate(
        { submissionId },
        { $set: update, $setOnInsert: { submissionId } },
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

  const current = loadTmpStatuses();
  const prev = current[submissionId] || {};
  const nextRecord = {
    status,
    note: cleanNote !== undefined ? cleanNote : prev.note || '',
    updatedAt: now.toISOString()
  };
  current[submissionId] = nextRecord;
  saveTmpStatuses(current);

  return {
    record: { submissionId, ...nextRecord },
    storageMode: 'ephemeral'
  };
}

module.exports = {
  ALLOWED_STATUSES,
  getAllStatuses,
  setCandidateStatus
};
