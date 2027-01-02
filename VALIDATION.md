# BioLab Connect | Validation workbook

[Application](README.md) · [Tests](test_lab.py) · [Database](schema.sql) · [HTTP handler](start.py)

**Scope** Local teaching simulator, synthetic samples only. This workbook records engineering checks and proposes qualification exercises. It does not establish fitness for regulated use.

## User requirements, functional specification and traceability

Each row connects a user requirement (URS) to a functional specification (FS) and a reproducible test. The row number is shared across all three.

| ID | User requirement | Functional acceptance criterion | Test in PracticeTests |
|---|---|---|---|
| 01 | Register a tube once | A second registration with the same label fails | test_duplicate_label |
| 02 | Preview a result safely | A preview leaves the run count unchanged | test_preview_is_unsaved |
| 03 | Accept instrument messages | The three simulated formats parse into expected fields | test_three_formats |
| 04 | Compare values in consistent units | Convert Hb from g/L to g/dL and reject unexpected units | test_conversion, test_invalid_units |
| 05 | Investigate import errors | Record the rejection without advancing the sample | test_rejected_packet_is_audited |
| 06 | Reject ambiguous packets | Reject extra CSV rows and duplicate JSON keys | test_csv_rejects_header_and_extra_row, test_json_rejects_bad_numbers_and_duplicate_keys |
| 07 | Trace corrections | Preserve raw text and log the before and after values | test_correction_preserves_source |
| 08 | Approve only the reviewed revision | An approval using an earlier revision fails after a correction | test_stale_approval |
| 09 | Separate review from data entry | Block technician approval and corrections after supervisor approval | test_access_and_lock |
| 10 | Repeat a measurement | Reject reused run IDs and allow fresh readings | test_duplicate_and_repeat |
| 11 | Hold results during QC warnings | A warning blocks approval | test_warning_blocks_approval |
| 12 | Evaluate successive controls | Two qualifying deviations on the same side fail the control. Opposite sides do not trigger this rule | test_two_warnings_same_side, test_different_sides |
| 13 | Recover after failed QC | Require a recovery note and a new run for affected pending results | test_failure_and_recovery |
| 14 | Enforce calibration status | Expiry blocks imports. Renewal still requires a passing control | test_expiry_requires_control |
| 15 | Resume work | Reopening the database restores the review state | test_reopen |

## Qualification exercises

Use a disposable copy and synthetic records. For each execution capture the commit, OS, Python version, operator, UTC time, expected and observed outcomes, evidence and deviations. Investigate deviations before repeating a test. Keep the original result.

### IQ · Installation

1. Record `git rev-parse HEAD` and `python3 --version`. Check that the files listed in the README are present.
2. Run `python3 -c "import sqlite3; print(sqlite3.sqlite_version)"` and `python3 start.py --no-browser --empty` in a fresh copy.
3. Open http://127.0.0.1:8765 and inspect the browser network panel. Expect the page, JavaScript, stylesheet and state request to load successfully. Retain the console output and a screenshot.

### OQ · Operational checks

Run `python3 -m unittest -v` from the repository root. Expect all 18 tests above to pass. To isolate the stale-review case run `python3 -m unittest -v test_lab.PracticeTests.test_stale_approval`. Record the exit code and full test output.

### PQ · Representative workflow

| Scenario | Procedure | Acceptance evidence |
|---|---|---|
| Routine review | Register a unique label on HEM-01, preview, import, review as Supervisor, then print | Compare label, Hb value and unit on the report with the run and source. Retain the report and event history |
| Concurrent correction | Open the same pending record in two tabs. Correct Hb in one. Attempt approval from the older view | No outdated approval. Reopen and check the corrected value and reason before approval |
| QC failure | Follow the [control exercise](GUIDE.md) with a pending result. Resolve the failure and acquire a fresh run | The prior run remains traceable. Only the new result proceeds to review |
| Restart | Stop and restart the server after approval | Same sample, run count, approval state and history |

## Verification report · 2 January 2027

Baseline [f72c412](https://github.com/prawinm-engineer/biolab-connect-lims/commit/f72c412814b35ffcb945757fb0c40f7cdbb9a686). Python 3.12.16 locally. **18 of 18 tests passed**. [GitHub Actions run](https://github.com/prawinm-engineer/biolab-connect-lims/actions/runs/53261087231) also passed on Python 3.11.

A separate loopback HTTP check registered QA-01 on HEM-01, simulated a packet, imported it and approved the current revision. All four commands returned HTTP 200. A final state read confirmed Approved. The check used a temporary SQLite database.

Full IQ and PQ exercises remain unexecuted. Browser printing, real instruments, sustained load and independent quality review are outside this evidence.

## Data model

```mermaid
erDiagram
    DEVICES ||--o{ SAMPLES : assigned
    DEVICES ||--o{ CONTROLS : checked
    SAMPLES ||--o{ RUNS : measured
    CONTROLS ||..o{ RUNS : contextualizes
    DEVICES {
        text code PK
        text due
        text qc
    }
    SAMPLES {
        text id PK
        text label UK
        text device FK
        text stage
        int revision
    }
    RUNS {
        text id PK
        text sample FK
        text raw
        text readings
        int qc_id
    }
    CONTROLS {
        int id PK
        text device FK
        real reading
        text verdict
    }
    EVENTS {
        int id PK
        text actor
        text target
        text before_value
        text after_value
        text reason
    }
```

The diagram shows selected columns. The application associates runs with controls through qc_id. SQLite does not enforce that link. Events use a text target that can refer to different record types.

## HTTP interface

Only use the loopback server. GET /api/state returns a JSON snapshot. POST /api/command accepts JSON up to 64,000 bytes. Example registration in a clean practice database:

```bash
curl -i http://127.0.0.1:8765/api/command \
  -H 'Content-Type: application/json' \
  -d '{"op":"register","role":"Technician","label":"QA-01","device":"HEM-01"}'
```

Use the returned id and latest sample revision for simulate, import and approve. Import requires the raw message. Approval requires the Supervisor role and a review note. HTTP 200 indicates success. Check 422 responses for business rules or invalid input, 400 for malformed commands and 403 for rejected request context. Role values are supplied by the client.

## ALCOA+ assessment

| Principle | Evidence | Remaining gap or proposed check |
|---|---|---|
| Attributable | Actor in event log | Authenticate a unique operator instead of selecting a role |
| Legible | Readable fields and printable report | Confirm readability after archival and restore |
| Contemporaneous | Application timestamps on events | Verify clock synchronization and detect drift |
| Original | Raw message survives correction | Protect originals from direct database edits |
| Accurate | Unit and input tests | Compare against independently prepared reference data |
| Complete | Rejected imports and corrections leave events | Challenge coverage for every administrative action |
| Consistent | Revisions and ordered event IDs | Test concurrent access and clock changes |
| Enduring | SQLite persistence | Define retention and test backups |
| Available | Local state and reports | Demonstrate recovery following loss of the host |

## 21 CFR Part 11 gap assessment

Educational comparison only. Applicability depends on intended use and applicable record requirements. No compliance claim or electronic signature capability is implied.

| Reference | Prototype evidence | Open work |
|---|---|---|
| [11.10(a–c)](https://www.law.cornell.edu/cfr/text/21/11.10) | Regression tests and local reports | Establish intended-use validation, complete export, retention and retrieval evidence |
| 11.10(d–h) | Role checks, revision checks and timestamped events | Authenticate users, protect audit history and verify instrument origin |
| 11.10(i–k) | Operating guide | Establish training records, accountability policies and document change control |
| [11.50](https://www.law.cornell.edu/cfr/text/21/11.50) and [11.70](https://www.law.cornell.edu/cfr/text/21/11.70) | A supervisor can approve a revision | Define signature meaning, signer identity and durable linkage to the signed record before relying on electronic signatures |

**Disposition** Suitable for demonstrating workflow logic with simulated inputs. Keep patient data and regulated decisions outside this application.
