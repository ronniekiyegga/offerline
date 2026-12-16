# CSV import and export

Use **Settings → Import CSV / Export CSV** in the application workspace. Import previews the file without writing. Correct every invalid row before confirming; a failed transaction adds nothing. A failed request keeps the preview available for retry.

## Format

UTF-8, comma-separated CSV with a header; quoted commas, doubled quotes and embedded newlines are supported. Import accepts up to 500 application records and 1 MiB of source CSV. Required columns are `company` and `role`. Optional columns are `jobUrl`, `location`, `workMode`, `stage`, `notes`, `nextStep`, `nextStepDueDate`.

```csv
company,role,stage,workMode,nextStep,nextStepDueDate
Example Ltd,Frontend Engineer,APPLIED,REMOTE,Follow up,2026-12-10
```

Stages: SAVED (default), APPLIED, SCREENING, INTERVIEWING, OFFER, ACCEPTED, REJECTED, WITHDRAWN. Work modes: REMOTE, HYBRID, ONSITE. Dates must be real YYYY-MM-DD dates and require a next step. Other limits and URL restrictions match the application form. Unknown or repeated columns and malformed quoting are rejected rather than silently dropping data.

## Duplicate and retry policy

A duplicate has the same trimmed, case-insensitive company and role, and the same trimmed, case-sensitive job URL (including an empty URL). Duplicates already owned by the signed-in user and duplicates within the file are skipped. They never update existing records. Matching is recomputed at commit; concurrent imports for a user are serialized inside the database transaction. A retry skips records created by the first request, including when its response was lost. This is record-based deduplication, not a permanent import receipt: editing or deleting identifying fields later can allow a later import to create a new record.

## Export and security

Export includes all applications owned by the signed-in user, regardless of current filters, with notes and the current open next step. It is not a full backup: IDs, timestamps, audit history and completed steps are not transferred. Imports create new IDs and truthful creation/next-step history at import time, including for closed stages.

Export quotes all data fields and prefixes formula-like spreadsheet cells with an apostrophe. The `offerlineCsvVersion` column enables removal of that escape when the unmodified export is imported again. Preserve that column and its values when round-tripping an Offerline export; external files need no version column. Files above the import limits need splitting into smaller batches.

The API enforces owner scoping and validates the CSV again on commit. The frontend uses the existing same-origin authenticated proxy. The larger bounded JSON envelope on the import route accommodates escaped CSV; other application requests retain their 100 KiB limit. No schema migration or new dependency is required.

## Verification

Parser tests: `apps/api/src/lib/application-csv.test.ts`.
Database tests: `apps/api/tests/integration/application-csv.int.test.ts` (isolated test database only).
Browser tests: `apps/web/e2e/csv.spec.ts` and `core-recovery.spec.ts`.
