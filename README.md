# BioLab Connect

**A local Laboratory Information Management System (LIMS) simulator for tracing a sample from registration to an approved report.**

An analyser sends a haemoglobin reading of **140 g/L**. The reviewer sees **14 g/dL**. How can they verify that the value belongs to the right tube, understand the conversion and check whether anyone changed it before approval?

BioLab Connect keeps the instrument message alongside the standardised readings and a history of decisions. You can play both sides of the workflow, first as the technician importing a run and then as the supervisor deciding whether to release it.

**Python 3.10+ · SQLite · JavaScript · 3 simulated instruments · 18 automated tests**

[Run locally](#run-locally) · [Try the review workflow](#try-the-review-workflow) · [Explore the database](schema.sql) · [Full walkthrough](GUIDE.md)

![BioLab Connect dashboard showing six samples, two pending reviews and three ready instruments](docs/overview.webp)

## Run locally

Download and extract the [project ZIP](https://github.com/prawinm-engineer/biolab-connect-lims/archive/refs/heads/main.zip), or run these commands with Git and Python installed.

```bash
git clone https://github.com/prawinm-engineer/biolab-connect-lims.git
cd biolab-connect-lims
python3 start.py
```

On Windows, double-click **Start-Windows.bat** or run `py -3 start.py`. The app uses the Python standard library. No packages or database server are required.

Keep the terminal open and visit [127.0.0.1:8765](http://127.0.0.1:8765/). The first launch creates a local SQLite database with six fictional samples. Changes persist across restarts.

## Try the review workflow

On a fresh database, **SMP-00006** is a registered complete blood count (CBC) sample. If it has already been processed, register a new CBC sample and use its ID.

1. **Capture the source.** As Technician, open **Samples → SMP-00006** and select **Generate packet**. Check the instrument, sample and run IDs. A preview leaves the sample in Registered.
2. **Import the run.** Import the packet and compare the original message with the stored readings. The sample moves to Review. Open **Trace the database links** to follow the conversion.
3. **Test a conflicting edit.** Open the pending sample in a second tab as Supervisor. In the Technician tab, correct a fictional reading and enter a reason. Try approving in the Supervisor tab without refreshing.
4. **Verify the safeguard.** The server rejects the outdated approval. Refresh, inspect the correction and approve the latest revision. Open **Reports** to print the result, then filter **Audit trail** by sample ID.

The important detail is the revision check. A supervisor can have permission to approve a result and still be looking at an obsolete version.

## How a sample moves through the lab

```mermaid
flowchart TD
    A[Registered sample] --> B{Packet valid and instrument ready?}
    B -->|No| C[Log rejection without storing a result]
    B -->|Yes| D[Store source and standardised readings]
    D --> E[Review]
    E -->|Correction with reason| F[Increment revision]
    F --> E
    E -->|Return or failed QC| G[Repeat]
    G -->|New run ID| B
    E -->|Supervisor approves current revision| H[Locked result and printable report]
```

A **sample ID** follows the tube throughout its lifecycle. A **run ID** identifies one acquisition. A repeat keeps the sample ID and receives a new run ID, so earlier attempts remain traceable.

### Instrument integration

The [instrument adapters](instruments.py) accept three message formats. Each adapter checks the payload before the workflow accepts a run.

| Simulator | Input | What the application records |
| --- | --- | --- |
| HEM-01 · Haematology analyser | Pipe-delimited text | CBC measurements, including haemoglobin converted from g/L to g/dL |
| UV-01 · Spectrophotometer | CSV | Absorbance and wavelength. Concentration would require a reference curve. |
| CF-01 · Centrifuge | JSON | Speed, duration and temperature as an equipment run |

To simulate an external sender, leave the server running and open a second terminal. Use a registered sample or one awaiting a repeat.

```bash
python3 send_run.py SMP-00006 --preview
python3 send_run.py SMP-00006
```

Each command generates a fresh packet. The first prints a preview. The second submits a new run over HTTP. Refresh the browser to see the updated status.

### What happens when a check fails?

| Scenario | System response | What to inspect |
| --- | --- | --- |
| Packet references another sample | Reject the import and record the reason | Audit trail and unchanged sample status |
| A run ID is submitted twice | Reject the duplicate | Run history |
| A control reading triggers a warning | Pause imports and approvals for that device | Quality control chart |
| Quality control fails | Move pending reviews for the device to Repeat | Affected samples and control history |
| A technician changes a pending value | Preserve the source and record the old value, new value and reason | Sample history |

The teaching rules use the distance from the control mean in standard deviations. A single reading beyond three standard deviations fails immediately. Two consecutive readings beyond two on the same side also fail. The [quality control exercise](GUIDE.md) shows how to reproduce a failure and recover.

## Inside the application

| Component | Responsibility |
| --- | --- |
| [Browser interface](web/lab.js) | Sample tracking, instrument previews, review, charts and printable reports |
| [Local HTTP server](start.py) | Serves the interface and handles state reads and commands |
| [Workflow engine](lab.py) | Checks roles, sample state, calibration, controls and revisions |
| [SQLite schema](schema.sql) | Links samples, runs, devices, controls and audit events |
| [Command-line sender](send_run.py) | Submits simulated instrument data independently of the browser |

A successful import writes the run, changes the sample state and records an audit event in one database transaction. If an unexpected error interrupts the transaction, the changes roll back together. A rejected packet deliberately leaves an audit event so that a failed attempt can be investigated.

## Verification

[Validation workbook](VALIDATION.md) · [Automated test runs](https://github.com/prawinm-engineer/biolab-connect-lims/actions/workflows/tests.yml)

Follow a result from the user requirement to its acceptance test, inspect the data model and HTTP commands, or review the ALCOA+ and Part 11 gap assessments.

From the project directory, run the [18 automated tests](test_lab.py).

```bash
python3 -m unittest -v
```

The suite covers all three formats, invalid units and malformed payloads, duplicate runs, source preservation, stale approvals, role restrictions, quality control, calibration expiry and database persistence.

## Scope

This is an educational simulation for **synthetic data only**. The role selector lets one person practise both jobs. It provides no identity authentication. The instruments use simulated messages and illustrative limits. The application has no live device connection, clinical validation or regulatory certification.
