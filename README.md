# @ai-native-solutions/fallclinic-sdk

Sovereign UK private healthcare clinic patient + episode management SDK, extracted verbatim from FallClinic v1.0.0.

**Informational and record-keeping only. NOT medical advice. NOT a prescribing system. NOT the NHS Spine.**

## What's in the box

- **CQC** — the 5 Key Lines of Enquiry (`KLOES`)
- **DSPT** — Data Security & Protection Toolkit status enum
- **Controlled Drugs** — Misuse of Drugs Regulations 2001 Schedule 2 & 3 register + balance arithmetic
- **Caldicott / MCA 2005** — patient consent, capacity, safeguarding record schemas
- **Drug interactions** — ~50 clinically significant BNF-shaped pairs (warfarin, SSRIs, opioids, ACE-i, statins, controlled drugs, contraceptives, etc.)
- **Blank-record factories** — firm, clinician, patient, episode, prescription, CD entry, safeguarding
- **Compliance flags** — clinician revalidation, appraisal, indemnity; firm PII; patient vulnerability + missed-appointment

## Install

```bash
npm install @ai-native-solutions/fallclinic-sdk
```

## Use

```js
import {
  KLOES, INTERACTIONS,
  newBlankPatient, newBlankPrescription,
  checkInteractions, cdBalance, clinicianFlags,
  DISCLAIMER
} from '@ai-native-solutions/fallclinic-sdk';

const patient = newBlankPatient('fm_clinic1', 'cn_drjones');
patient.regularMedications = ['warfarin', 'simvastatin'];

const hits = checkInteractions(patient, 'ibuprofen', []);
// [{ a: 'ibuprofen', b: 'warfarin', sev: 'SEVERE', note: 'GI bleeding risk · avoid' }, ...]

const morphineBalance = cdBalance('morphine', cdRegisterArray);
```

## API

| Export | Kind | Purpose |
|---|---|---|
| `VERSION` | string | Package version |
| `DISCLAIMER` | string | Full informational-only disclaimer text |
| `KLOES` | array | 5 CQC KLOEs with id/name/desc |
| `PROF_BODIES` | array | GMC, GDC, NMC, HCPC, GPhC, GOC, GOsC, GCC, other |
| `CD_SCHEDULES` | object | Sch 2 & Sch 3 controlled-drug labels |
| `DSPT_STATUSES` | array | DSPT status enum |
| `INTERACTIONS` | array | ~50 drug-pair interaction rows `[a, b, severity, note]` |
| `daysFromNow(ts)` | fn | Days between now and a millisecond timestamp |
| `ageFromDob(dob)` | fn | Age in years from ISO date |
| `patientName(p)` | fn | Formatted full name |
| `newBlankFirm()` | fn | New clinic/firm record |
| `newBlankClinician(firmId)` | fn | New clinician record |
| `newBlankPatient(firmId, clinicianId)` | fn | New patient record with consent/capacity/vulnerability structure |
| `newBlankEpisode(patientId, clinicianId)` | fn | New episode of care |
| `newBlankPrescription(patientId, episodeId, clinicianId)` | fn | New Rx record |
| `newBlankCD(firmId, clinicianId1)` | fn | New CD register entry |
| `newBlankSafeguarding(firmId, patientId, raisedBy)` | fn | New safeguarding record |
| `clinicianFlags(c)` | fn | Revalidation/appraisal/indemnity flags |
| `firmFlags(f)` | fn | Clinic professional-indemnity flags |
| `patientFlags(p, episodes)` | fn | Vulnerability/appointment/open-episode flags |
| `checkInteractions(patient, newDrug, rxHistory)` | fn | Returns array of interaction hits |
| `cdBalance(drug, cdRegister)` | fn | Ledger balance for a CD |
| `cdUniqueDrugs(cdRegister)` | fn | Distinct drugs in the register |
| `cdScheduleLabel(schedule)` | fn | Human label for `'2'` or `'3'` |

## Playground

Interactive browser demo: [sjgant80-hub.github.io/fallclinic-sdk](https://sjgant80-hub.github.io/fallclinic-sdk/)

## Companions

- **[fallclinic-mcp](https://github.com/sjgant80-hub/fallclinic-mcp)** — MCP server (stdio) for Claude Desktop / Claude Code
- **[fallclinic-api](https://github.com/sjgant80-hub/fallclinic-api)** — HTTP API wrapper (Express + Docker)

## Legal

MIT licensed. Data schemas modelled on UK regulations current at the time of extraction. Users are responsible for verifying regulatory compliance (CQC registration, DSPT submission, Caldicott, MCA 2005, safeguarding referrals, controlled-drug governance). This SDK does not constitute clinical or legal advice.
