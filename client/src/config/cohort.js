import { parseIstDate } from '../utils/istTime';

/**
 * Central Cohort / Hiring Configuration
 * -----------------------------------
 * Defaults can be overridden via:
 *   1) Vercel / Vite environment variables (VITE_COHORT_NAME, VITE_TALLY_FORM_ID, VITE_INTAKES_OPEN, VITE_INTAKE_START_AT)
 *   2) Runtime Cohort Settings saved in /manage (persisted in MongoDB when MONGODB_URI is set)
 */

export const DEFAULT_COHORT_CONFIG = {
  cohortName: (import.meta.env.VITE_COHORT_NAME || 'Winter 2K27').trim(),
  tallyFormId: (import.meta.env.VITE_TALLY_FORM_ID || 'e5aP7o').trim(),
  intakesOpen: String(import.meta.env.VITE_INTAKES_OPEN || 'true').toLowerCase() !== 'false',
  intakeStartAt: (import.meta.env.VITE_INTAKE_START_AT || '').trim(),
  intakeEndAt: (import.meta.env.VITE_INTAKE_END_AT || '').trim(),
  selectionUnlockAt: ''
};

export function getIntakeState(config) {
  if (!config || config.intakesOpen === false) return 'closed';
  if (config.intakeStartAt) {
    const startDate = parseIstDate(config.intakeStartAt);
    if (startDate && Date.now() < startDate.getTime()) {
      return 'upcoming';
    }
  }
  if (config.intakeEndAt) {
    const endDate = parseIstDate(config.intakeEndAt);
    if (endDate && Date.now() >= endDate.getTime()) {
      return 'closed';
    }
  }
  return 'open';
}

export function getTallyEmbedUrl(formId) {
  const cleanId = (formId || DEFAULT_COHORT_CONFIG.tallyFormId).trim();
  return `https://tally.so/embed/${encodeURIComponent(cleanId)}?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1`;
}

export function slugifyCohort(name) {
  return (name || 'cohort')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
