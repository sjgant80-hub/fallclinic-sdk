// @ai-native-solutions/fallclinic-sdk
// Sovereign UK private healthcare clinic SDK.
// INFORMATIONAL ONLY · NOT MEDICAL ADVICE · NOT A PRESCRIBING SYSTEM.
// Verbatim data extracted from FallClinic v1.0.0.

export const VERSION = '1.0.0';
export const DISCLAIMER =
  'FallClinic SDK is an informational and record-keeping aid for UK private ' +
  'healthcare clinics. It is NOT a prescribing system, NOT the NHS Spine, and ' +
  'NOT medical advice. Clinicians remain fully responsible for clinical decisions, ' +
  'prescribing, safeguarding referrals, CQC registration/compliance, and ' +
  'confidentiality obligations under Caldicott, DPA 2018/UK GDPR and MCA 2005.';

// ─── CQC Key Lines of Enquiry ──────────────────────────────────────
export const KLOES = [
  { id: 'safe',       name: 'Safe',       desc: 'People are protected from abuse and avoidable harm.' },
  { id: 'effective',  name: 'Effective',  desc: 'Care, treatment and support achieves good outcomes, helps people maintain quality of life.' },
  { id: 'caring',     name: 'Caring',     desc: 'Staff involve and treat people with compassion, kindness, dignity and respect.' },
  { id: 'responsive', name: 'Responsive', desc: 'Services are organised so that they meet people’s needs.' },
  { id: 'well-led',   name: 'Well-led',   desc: 'Leadership, management and governance assures high-quality, person-centred care.' }
];

// ─── UK regulated professional bodies ──────────────────────────────
export const PROF_BODIES = ['GMC', 'GDC', 'NMC', 'HCPC', 'GPhC', 'GOC', 'GOsC', 'GCC', 'other'];

// ─── Controlled Drugs · Misuse of Drugs Regulations 2001 ───────────
export const CD_SCHEDULES = {
  '2': 'Schedule 2 (e.g. morphine, diamorphine, methadone, oxycodone, fentanyl, pethidine, cocaine)',
  '3': 'Schedule 3 (e.g. midazolam, temazepam, buprenorphine, tramadol, gabapentin, pregabalin)'
};

// ─── Embedded BNF-shaped interaction list (~50 pairs · NOT exhaustive) ──
export const INTERACTIONS = [
  ['warfarin','aspirin','SEVERE','Increased bleeding risk · INR'],
  ['warfarin','ibuprofen','SEVERE','GI bleeding risk · avoid'],
  ['warfarin','amiodarone','SEVERE','Potentiates warfarin · halve dose'],
  ['warfarin','clarithromycin','SEVERE','Raises INR significantly'],
  ['warfarin','metronidazole','SEVERE','Raises INR'],
  ['warfarin','fluconazole','MODERATE','Raises INR'],
  ['warfarin','paracetamol','MODERATE','Prolonged use may raise INR'],
  ['simvastatin','clarithromycin','SEVERE','Rhabdomyolysis risk · stop statin'],
  ['simvastatin','erythromycin','SEVERE','Rhabdomyolysis risk'],
  ['simvastatin','amiodarone','MODERATE','Max 20mg simva'],
  ['simvastatin','amlodipine','MODERATE','Max 20mg simva'],
  ['amiodarone','digoxin','SEVERE','Reduce digoxin 50%'],
  ['digoxin','furosemide','MODERATE','Hypokalaemia ↑ digoxin toxicity'],
  ['lithium','ibuprofen','SEVERE','NSAIDs raise lithium · toxicity'],
  ['lithium','diuretics','SEVERE','Raises lithium · toxicity'],
  ['lithium','ACE-inhibitor','SEVERE','Raises lithium'],
  ['methotrexate','trimethoprim','SEVERE','Pancytopenia risk · avoid'],
  ['methotrexate','NSAID','MODERATE','Reduces clearance'],
  ['SSRI','tramadol','SEVERE','Serotonin syndrome'],
  ['SSRI','triptan','MODERATE','Serotonin syndrome'],
  ['SSRI','MAOI','SEVERE','Serotonin syndrome · 14-day washout'],
  ['SSRI','NSAID','MODERATE','GI bleeding risk'],
  ['SSRI','warfarin','MODERATE','Bleeding risk'],
  ['MAOI','tyramine-foods','SEVERE','Hypertensive crisis'],
  ['MAOI','pethidine','SEVERE','Serotonin syndrome'],
  ['clopidogrel','omeprazole','MODERATE','Reduces clopidogrel · prefer pantoprazole'],
  ['clopidogrel','aspirin','MODERATE','Bleeding · per cardiology'],
  ['ACE-inhibitor','spironolactone','SEVERE','Hyperkalaemia'],
  ['ACE-inhibitor','NSAID','MODERATE','Renal failure · esp elderly'],
  ['ACE-inhibitor','lithium','SEVERE','Lithium toxicity'],
  ['beta-blocker','verapamil','SEVERE','Bradycardia · AV block'],
  ['beta-blocker','diltiazem','SEVERE','Bradycardia · AV block'],
  ['theophylline','ciprofloxacin','SEVERE','Theophylline toxicity'],
  ['theophylline','erythromycin','SEVERE','Theophylline toxicity'],
  ['phenytoin','fluconazole','MODERATE','Phenytoin toxicity'],
  ['phenytoin','warfarin','MODERATE','Initial INR rise then fall'],
  ['carbamazepine','warfarin','MODERATE','Reduces warfarin effect'],
  ['carbamazepine','clarithromycin','SEVERE','Carbamazepine toxicity'],
  ['oral-contraceptive','rifampicin','SEVERE','Contraceptive failure'],
  ['oral-contraceptive','antiepileptic','MODERATE','Reduced contraceptive effect'],
  ['oral-contraceptive','antibiotic','LOW','Most antibiotics no longer thought to interact'],
  ['metformin','contrast-iodinated','SEVERE','Stop 48h pre/post · lactic acidosis'],
  ['ciclosporin','grapefruit','SEVERE','Raises ciclosporin'],
  ['ciclosporin','statin','MODERATE','Myopathy risk'],
  ['allopurinol','azathioprine','SEVERE','Pancytopenia · reduce azathioprine 75%'],
  ['allopurinol','warfarin','MODERATE','Raises INR'],
  ['NSAID','ACE-inhibitor','MODERATE','Renal impairment'],
  ['NSAID','diuretic','MODERATE','Reduces diuretic effect'],
  ['opioid','benzodiazepine','SEVERE','Respiratory depression'],
  ['opioid','alcohol','SEVERE','Respiratory depression']
];

// ─── Helpers ───────────────────────────────────────────────────────
const _uid = (pfx) =>
  (pfx || '') +
  (typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
    : Math.random().toString(36).slice(2, 14));

export const daysFromNow = (ts) =>
  ts ? Math.floor((ts - Date.now()) / (24 * 3600 * 1000)) : null;

export const ageFromDob = (dob) => {
  if (!dob) return null;
  const d = new Date(dob);
  const a = new Date();
  let age = a.getFullYear() - d.getFullYear();
  const m = a.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && a.getDate() < d.getDate())) age--;
  return age;
};

export const patientName = (p) =>
  p ? [p.title, p.firstName, p.lastName].filter(Boolean).join(' ') || 'unnamed' : '—';

// ─── Blank-record factories (schemas) ──────────────────────────────
export function newBlankFirm() {
  return {
    id: 'fm_' + _uid(),
    createdAt: Date.now(), updatedAt: Date.now(),
    name: '', tradingName: '',
    cqcRegistered: true, cqcRegNo: '', cqcRegisteredManager: '',
    odsCode: '', companiesHouseNo: '', vatNumber: '',
    registeredAddress: { line1: '', line2: '', city: '', postcode: '', country: 'GB' },
    piInsurer: '', piPolicyNo: '', piCover: 0, piExpiresAt: null,
    dsptStatus: 'not-applicable', dsptLastSubmittedAt: null,
    caldicottGuardian: '', informationGovernanceLead: '',
    brandColor: '#7a1818', setupCompletedAt: null
  };
}

export function newBlankClinician(firmId = '') {
  return {
    id: 'cn_' + _uid(),
    firmId,
    createdAt: Date.now(), updatedAt: Date.now(), archivedAt: null,
    name: '', role: 'GP', email: '', phone: '',
    professionalBody: 'GMC', registrationNo: '',
    revalidationDue: null, appraisalLastAt: null, dbsCheckedAt: null,
    indemnityProvider: '', indemnityCover: 0, indemnityExpiry: null,
    status: 'active', startedAt: Date.now(), leftAt: null
  };
}

export function newBlankPatient(firmId = '', primaryClinicianId = '') {
  return {
    id: 'pt_' + _uid(),
    firmId, ts: Date.now(), updatedAt: Date.now(), dischargedAt: null,
    title: '', firstName: '', lastName: '', dob: '', sex: '',
    nhsNumber: '', preferredPronouns: '', ethnicity: '', languagePreference: 'en',
    email: '', phone: '',
    address: { line1: '', line2: '', city: '', postcode: '', country: 'GB' },
    nextOfKin: { name: '', relationship: '', phone: '' },
    gpName: '', gpAddress: { line1: '', city: '', postcode: '' }, gpEmail: '',
    consentToTreatment: { given: false, givenAt: null, by: '', scope: '', withdrawAt: null },
    consentToShare: { givenAt: null, recipients: [], scope: '', withdrawAt: null },
    marketingOptIn: false,
    vulnerabilityFlag: false, vulnerabilityNotes: '', safeguardingConcerns: [], capacityNotes: '',
    allergies: [], regularMedications: [], conditions: [], familyHistory: '',
    episodes: [],
    nextAppointmentAt: null,
    primaryClinicianId
  };
}

export function newBlankEpisode(patientId, clinicianId = '') {
  return {
    id: 'ep_' + _uid(),
    patientId, clinicianId,
    openedAt: Date.now(), closedAt: null,
    presenting: '', diagnosis: '', plan: '',
    notes: [], prescriptionIds: [], procedures: [], documentsHeld: [], invoices: []
  };
}

export function newBlankPrescription(patientId, episodeId = null, clinicianId = '') {
  return {
    id: 'rx_' + _uid(),
    patientId, episodeId, clinicianId, ts: Date.now(),
    drug: '', formulation: '', dose: '', frequency: '', duration: '', quantity: '',
    batchNo: '', expiry: '',
    prescribedBy: '', dispensedBy: '', dispensedAt: null, notes: ''
  };
}

export function newBlankCD(firmId = '', clinicianId1 = '') {
  return {
    id: 'cd_' + _uid(),
    firmId, ts: Date.now(),
    drug: '', schedule: '2', strength: '',
    tx: 'received', qty: 0, unit: 'mg',
    patientId: null, prescriptionRef: '',
    supplier: '', invoiceNo: '', batchNo: '', expiry: '',
    destructionMethod: '', destructionReason: '',
    clinicianId1, clinicianId2: '', witnessNote: ''
  };
}

export function newBlankSafeguarding(firmId = '', patientId = null, raisedBy = '') {
  return {
    id: 'sg_' + _uid(),
    firmId, ts: Date.now(),
    patientId, type: 'adult', concern: '',
    raisedBy, referredTo: '', referralDate: null,
    outcome: '', status: 'open',
    caldicottJustification: ''
  };
}

// ─── Compliance flags (critical-date surfacing) ────────────────────
export function clinicianFlags(c) {
  const f = [];
  if (!c) return f;
  const r = daysFromNow(c.revalidationDue);
  if (r !== null && r < 0) f.push({ sev: 'red', msg: 'Revalidation overdue' });
  else if (r !== null && r < 90) f.push({ sev: 'amber', msg: 'Revalidation due in ' + r + 'd' });
  const a = c.appraisalLastAt ? daysFromNow(c.appraisalLastAt + 365 * 24 * 3600 * 1000) : null;
  if (a !== null && a < 0) f.push({ sev: 'amber', msg: 'Annual appraisal overdue' });
  const ix = daysFromNow(c.indemnityExpiry);
  if (ix !== null && ix < 0) f.push({ sev: 'red', msg: 'Indemnity expired' });
  else if (ix !== null && ix < 30) f.push({ sev: 'amber', msg: 'Indemnity in ' + ix + 'd' });
  return f;
}

export function firmFlags(firm) {
  const out = [];
  if (!firm) return out;
  const ix = daysFromNow(firm.piExpiresAt);
  if (ix !== null && ix < 0) out.push({ sev: 'red', msg: 'Clinic PII expired' });
  else if (ix !== null && ix < 30) out.push({ sev: 'amber', msg: 'Clinic PII in ' + ix + 'd' });
  return out;
}

export function patientFlags(p, episodes = []) {
  const f = [];
  if (!p) return f;
  if (p.vulnerabilityFlag) f.push({ sev: 'amber', msg: 'Vulnerable patient flag' });
  const ap = daysFromNow(p.nextAppointmentAt);
  if (ap !== null && ap < 0) f.push({ sev: 'amber', msg: 'Missed appointment' });
  const open = episodes.filter(e => e.patientId === p.id && !e.closedAt).length;
  if (open > 0) f.push({ sev: 'green', msg: open + ' open episode' + (open > 1 ? 's' : '') });
  return f;
}

// ─── Drug interaction check (patient meds + Rx history vs new drug) ─
export function checkInteractions(patient, newRxName, patientRxHistory = []) {
  const out = [];
  if (!patient || !newRxName) return out;
  const meds = (patient.regularMedications || [])
    .map(m => (typeof m === 'string' ? m : m && m.name))
    .filter(Boolean);
  const existing = patientRxHistory.map(r => r.drug).filter(Boolean);
  const all = [...meds, ...existing].map(x => String(x).toLowerCase());
  const n = String(newRxName).toLowerCase();
  for (const [a, b, sev, note] of INTERACTIONS) {
    const al = a.toLowerCase(), bl = b.toLowerCase();
    if ((n.includes(al) || al.includes(n)) && all.some(m => m.includes(bl) || bl.includes(m))) {
      out.push({ a: newRxName, b, sev, note });
    } else if ((n.includes(bl) || bl.includes(n)) && all.some(m => m.includes(al) || al.includes(m))) {
      out.push({ a: newRxName, b: a, sev, note });
    }
  }
  return out;
}

// ─── Controlled Drugs ledger arithmetic ────────────────────────────
export function cdBalance(drug, cdRegister = []) {
  let bal = 0;
  for (const e of cdRegister) {
    if (e.drug !== drug) continue;
    const q = +e.qty || 0;
    if (e.tx === 'received') bal += q;
    else bal -= q;
  }
  return bal;
}

export function cdUniqueDrugs(cdRegister = []) {
  return Array.from(new Set(cdRegister.map(e => e.drug).filter(Boolean)));
}

export function cdScheduleLabel(schedule) {
  return CD_SCHEDULES[String(schedule)] || null;
}

// ─── DSPT statuses (Data Security & Protection Toolkit) ────────────
export const DSPT_STATUSES = [
  'not-applicable',
  'not-started',
  'in-progress',
  'standards-met',
  'standards-exceeded',
  'standards-not-met'
];

// ─── Default export (bundle) ───────────────────────────────────────
export default {
  VERSION,
  DISCLAIMER,
  KLOES,
  PROF_BODIES,
  CD_SCHEDULES,
  DSPT_STATUSES,
  INTERACTIONS,
  daysFromNow,
  ageFromDob,
  patientName,
  newBlankFirm,
  newBlankClinician,
  newBlankPatient,
  newBlankEpisode,
  newBlankPrescription,
  newBlankCD,
  newBlankSafeguarding,
  clinicianFlags,
  firmFlags,
  patientFlags,
  checkInteractions,
  cdBalance,
  cdUniqueDrugs,
  cdScheduleLabel
};

// ─── Smoke-test when run directly ──────────────────────────────────
if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
    (process.argv[1] && process.argv[1].endsWith('index.js'))) {
  const p = newBlankPatient('fm_test', 'cn_test');
  p.regularMedications = ['warfarin'];
  const hits = checkInteractions(p, 'ibuprofen', []);
  console.log('fallclinic-sdk v' + VERSION);
  console.log('KLOEs:', KLOES.length, '· INTERACTIONS:', INTERACTIONS.length);
  console.log('Interaction test warfarin+ibuprofen ->', JSON.stringify(hits));
  console.log('CD balance test:', cdBalance('morphine', [
    { drug: 'morphine', tx: 'received', qty: 100 },
    { drug: 'morphine', tx: 'dispensed', qty: 30 }
  ]));
  console.log(DISCLAIMER);
}
