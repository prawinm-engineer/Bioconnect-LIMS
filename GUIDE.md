# BioLab Connect | From one tube to one report

This is a local teaching model of a Laboratory Information Management System (LIMS).
Use invented records only. All limits, instrument messages, calibration periods
and release rules are examples chosen for this exercise. They must not be used
to make medical decisions or operate a real laboratory.

## 1. Orient yourself

The sidebar follows the main jobs in the lab. The top-right menu changes your
acting role. The server checks the declared role for each write. Anyone using the
app can select either role, which makes practising both sides easy.

| Screen | What you can investigate |
| --- | --- |
| Overview | Counts from the database, the six newest samples and current readiness |
| Samples | Register, search, filter, export and open a sample |
| Instruments | Inspect each format, see the queue, renew or expire calibration |
| Quality control | Record reference readings and inspect a control chart |
| Review queue | Open pending results, check source data and make a decision |
| Reports | View approved results and print or save through the browser |
| Audit trail | Filter actions by ID, role, reason or change and export the list |
| Learning guide | Seven exercises with questions and answer explanations |
| Database | Inspect stored rows and see how a join connects them |

On a fresh default launch, SMP-00001 and 00002 are approved, 00003 and 00004
await review, and 00005 and 00006 are registered. The last two still need data.
Every device has eight fictional baseline controls. The Overview counts all
approved samples over the lifetime of this practice database.

## 2. Follow one transaction

Register a CBC with label PRACTICE-01. On an untouched default database its ID
will be SMP-00007. Always use the ID that appears on your own screen.

    Browser form → POST /api/command → role and stage checks → Python function
                 → database transaction → audit event → GET /api/state → screen

A transaction groups changes. For example, a successful import inserts the run,
moves the sample to Review and writes an event together. An unexpected exception
rolls the transaction back. A rejected packet has its own deliberate outcome.
The rejection event is committed, but no result is inserted.

The label is a human reference. The accession ID is the system's unique key.
A run ID identifies a single acquisition. A repeat uses the same accession and
a fresh run ID. The printable Code 39 label represents the accession ID.
It is illustrative and has not been tested with a physical scanner.

| Current state | Action | New state |
| --- | --- | --- |
| Registered | Successful import by technician | Review |
| Review | Correction with reason by technician | Review, revision increases |
| Review | Return with reason by supervisor | Repeat |
| Review | Failed QC or changed calibration | Repeat |
| Repeat | New accepted run | Review |
| Review | Approval with note by supervisor | Approved |
| Approved | Further changes to results | Blocked |

One sample has one chosen test and instrument in this design. To practise a
different test, register another sample. A centrifuge record documents an
equipment run. It does not produce a blood measurement.

## 3. Understand the integration layer

Open your new sample and press Generate packet. This only previews the message.
The simulator produces a fresh random run ID with invented values. It has
no connection to hardware. You can download the message or load a saved file
of the same format for that sample using the file chooser under the message.

A simple teaching message might begin as follows.

    H|HEM-01|SMP-00007|R-DEMO001
    Hb|140|g/L
    WBC|6.5|10^9/L
    RBC|4.8|10^12/L
    Platelets|252|10^9/L
    END

H introduces a header. The next fields identify the device, sample and run.
Each measurement row has a name, value and unit. END closes the packet.
There are 10 decilitres in a litre. A value of 140 g/L becomes 14 g/dL.
The original message is retained, while the standardized readings are stored
as JSON. Expand Trace the database links to see the calculation on your run.

For UV-01 the first CSV row defines five columns. The second provides a single
set of readings. This example records absorbance and wavelength. It intentionally
omits a concentration calculation because no reference curve is supplied.

For CF-01 the payload is JSON. The instrument keys rpm, seconds and temp_c map
to Speed, Duration and Temperature. The adapter rejects unexpected keys, repeated
keys and non-numeric or non-finite readings. All three adapters use synthetic
input bounds to catch obvious malformed data. These are not reference intervals.

The text format is custom, with no ASTM or HL7 conformance claim. All three
formats are carried as raw text in the same local HTTP API. There is no serial
driver, vendor handshake or continuously monitored folder.

### Try three errors

1. Change the accession ID to SMP-99999. The import should fail with a mismatch.
   Look for Import rejected in Audit trail. Returning to the screen discards an
   unsubmitted draft, so download it first if you need to reuse it.
2. On a fresh CBC packet replace g/L with mg. The parser should reject the unit.
3. Save a good packet before importing. Have a supervisor request a repeat.
   Generate a new preview and load the old file. The old run ID should fail.
   Generate a fresh packet and import again.

### Send a packet from a separate program

Leave the app running. Open a second terminal in the same folder. Choose an
ID still in Registered or Repeat. Replace SMP-00006 with that ID as needed.

    py -3 send_run.py SMP-00006 --preview
    py -3 send_run.py SMP-00006

Use python3 on Linux or macOS. Each invocation generates a new packet. Preview
prints it without importing. The second command sends a newly generated packet.
Refresh the browser to see Review. If using a different port pass --port 8770
to both programs. The sender declares the Technician role independently.

## 4. Review, correction and traceability

Compare the stored result with the original packet, check the accession and
read the control ID. As Technician click Correct on a pending value. Enter a
different fictional reading and a reason. Inspect the old and new values in
Sample history. The raw packet stays unchanged. The normalized JSON reflects
the current value. Events preserve the sequence of manual changes.

For a second exercise, open a pending sample in two tabs. Switch one tab to
Supervisor. Correct the result in the other tab. Approving in the first tab
without refreshing should fail because its revision is stale. Refresh, review
the updated value and decide again.

A supervisor can request a repeat or approve. A repeat keeps the old run.
Approval makes the latest run read-only in the application. It also creates
a release event. Reports display the latest approved data and the time from
registration to approval. Report viewing is available to both roles. The
Print / Save PDF action asks the server to log a report request, then opens
the browser's print dialog. This event cannot prove a copy was actually saved.
Use the application button to practise this flow. Browser printing itself
cannot be prevented. Disable browser headers and footers for a cleaner PDF.

## 5. Quality control exercise

A control is a fictional reference with an assigned target and spread.
It is separate from your sample. The control chart uses the control ID on the
horizontal axis and distance from target in SD units on the vertical axis.

    z = (observed value - target mean) / standard deviation

For HEM-01 the assigned mean is 14 and SD is 0.2. Subtract 14 from 14.5 to
get 0.5. Divide by 0.2 to obtain +2.5 SD. The chart plots +2.5.

| Practice condition | Decision in this application |
| --- | --- |
| Absolute z at most 2 | Pass |
| Absolute z above 2 through 3 | Warning, temporarily pause imports and approvals |
| Two consecutive values beyond 2 on the same side | Fail under 2-2s |
| Absolute z above 3 | Fail under 1-3s, evaluated first |

This is a simplified single-level demonstration of selected Westgard-style
rules. One synthetic control per device is used, including a speed check on CF-01.
A warning can be cleared by a passing control. A failure moves all pending reviews
on the affected device to Repeat. Existing approved reports remain frozen.

Leave a CBC in Review. As Technician choose Quality control and HEM-01. Click
+2.5 SD and Record control twice, selecting the preset again for the second run.
The first decision is Warning and the second is Fail. Select At mean, document
a fictional investigation, and record the control. A passing control restores
readiness, but the affected sample still requires a new run. This is the
conservative policy chosen for this learning exercise. A fresh control after a
failure or calibration starts a new sequence.

## 6. Calibration exercise

Calibration here is a register of fictional checks and due dates. No instrument
is physically adjusted. As Supervisor select Instruments and UV-01. Simulate
expiry and give a reason. Open a UV sample awaiting a run. Resolve hold points
to the affected device. Choose Instruments, record a calibration with a fictional
certificate ID, then return to Quality control as Technician and record At mean.

A recorded calibration is valid through its displayed due date, 30 days from
the simulated renewal in UTC. Dates on events are stored in UTC and displayed
in the browser's time zone. Changing calibration moves pending reviews to Repeat
and leaves QC pending. A date expiring naturally blocks release until renewal.
Audit trail can be searched by UV-01 for all these changes.

## 7. Read the database and source code

Open Database. The five tables are connected as follows.

    devices.code ── samples.device
    samples.id   ── runs.sample
    devices.code ── controls.device
    controls.id  ── runs.qc_id
    events.target = an instrument code or a sample ID

One sample can have many runs. Each accepted run stores a snapshot of the
calibration due date and identifies the passing control used at import.
The explorer shows an example SQL JOIN and its equivalent result assembled
from the loaded rows. There is no arbitrary SQL execution in the browser.
For hands-on SQL, work on a copy of the practice file while the server is stopped.

    SELECT s.id, s.stage, COUNT(r.id) AS attempts
    FROM samples s LEFT JOIN runs r ON r.sample = s.id
    GROUP BY s.id, s.stage ORDER BY s.id;

LEFT JOIN keeps registered samples with zero runs. Compare this with the
inner JOIN in the explorer, which only shows accepted runs.

Read the source in this order.

1. schema.sql defines storage. Look at primary keys and references.
2. instruments.py defines device metadata, units, simulate and parse.
3. lab.py contains Lab.register, import_run, control, calibration, review
   and event. Lab.execute routes every action. Lab.transaction commits or
   rolls back. Lab.snapshot returns the teaching dataset to the interface.
4. start.py accepts local requests and serves the three files in web/.
5. web/lab.js builds each screen. Search for detail, packet, lineage,
   quality, report, command and render. lab.css controls the layout.
6. send_run.py is a separate HTTP client. test_lab.py contains small,
   repeatable examples of correct behaviour and expected rejection.

Run the tests with py -3 -m unittest -v or python3 -m unittest -v.
The tests create disposable SQLite databases. They leave your practice
records alone. Change one expected value in a copy of a test and rerun it
to see how an assertion identifies a regression.

## 8. Optional PostgreSQL mode

SQLite is the tested default. PostgreSQL support is included but was not
runtime-tested in the build environment. Use a separate empty practice database
owned by your local training account. Never point this at an existing lab system.
Use one server process per database. No migration between modes is automatic.

In PowerShell with PostgreSQL already installed and a local role configured,
create the database once and install the optional driver in a virtual environment.

    createdb -U postgres biolab_practice
    py -3 -m venv .venv
    .\.venv\Scripts\python.exe -m pip install "psycopg[binary]>=3.1,<4"
    $env:BIOLAB_DSN = "host=127.0.0.1 dbname=biolab_practice user=postgres"
    .\.venv\Scripts\python.exe start.py

Replace postgres with your own local role. The example assumes your PostgreSQL
client authentication is already configured, such as via a local password file.
You can also create the empty database in pgAdmin. On startup the app creates
the schema and seeds training records. Confirm PostgreSQL appears in the sidebar.
Stop the server with Ctrl+C. To return to SQLite in that PowerShell session run

    Remove-Item Env:BIOLAB_DSN
    py -3 start.py

On macOS or Linux use python3 -m venv .venv, the .venv/bin/python executable
and export BIOLAB_DSN with the same connection string. Use unset BIOLAB_DSN
to switch back. The database contents remain separate.

## 9. Explain it in a Zifo interview

Demonstrate one import, intentionally reject a wrong ID, show the normalized
reading and reconstruct the approval from events. Explain the distinction
between identifying a sample, identifying an acquisition and recording a
decision. Then describe one test that proves an invalid action was refused.

Be precise about what you ran. Say SQLite if that is the database you used.
Mention PostgreSQL as an optional adapter until you have verified it yourself.
This project demonstrates traceability and role-based workflow concepts.
It has no authenticated users, tamper-proof audit storage, validated electronic
signatures, real device certification, patient safeguards or regulatory validation.
It is designed for one learner and small synthetic datasets.
