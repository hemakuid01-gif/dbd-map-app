# DBD Jepara Surveillance API Notes

This document records the application contracts that are important for maintenance, security review, and frontend integration.

## Authentication and authorization

Manus OAuth establishes the session cookie. Procedures that mutate or expose operational data use `adminProcedure`; a regular authenticated user receives a permission error. Public endpoints are intentionally limited to geographic aggregates and map-safe case fields.

| Procedure | Access | Purpose |
| --- | --- | --- |
| `cases.list` | Public | Map-safe case locations and aggregate counts. Patient identity fields are removed before the response leaves the server. |
| `cases.managementList` | Admin | Paginated case-management data with search, allow-listed sorting, filters, and total count. |
| `cases.create`, `cases.update`, `cases.delete`, `cases.importBulk` | Admin | Create and manage case records. New records are always stored as verified; manual verification changes are not exposed. |
| `facilities.puskesmas`, `facilities.fasyankes` | Public reference | Return facility options filtered by regency. Patient data is never returned. |
| `cases.weeklyTrend`, `cases.stats` | Public | Aggregate trend and summary data without patient identity fields. |
| `admin.users.list` | Admin | List users and roles. |
| `admin.users.updateRole` | Admin | Change a user's role. The owner and the current administrator cannot be demoted through this procedure. |
| `admin.exportData`, `admin.resetData` | Admin | Sensitive data export and destructive reset. Export/reset actions are audited; reset requires a backup and explicit confirmation. Use only with explicit operational approval. |

## Management pagination contract

`cases.managementList` accepts `provinceId`, `regencyId`, `severity`, `search`, `limit`, `offset`, `sortField`, and `sortOrder`. `sortField` is an allow-list of `reportDate`, `casesCount`, `deathsCount`, and `severity`; arbitrary SQL fragments are never accepted. The response has the shape `{ items, total }`.

The CaseTable should reset `offset` to zero whenever search, filter, or sorting changes. It should use `total` to compute page controls and distinguish an empty database from an empty search result. Admin rows include Puskesmas, diagnosing Fasyankes, age calculated at the report date, and weight in kilograms. The public `cases.list` response removes those clinical and facility identifiers.

`cases.create` accepts `puskesmasId`, an optional `fasyankesId` or `fasyankesName`, `dateOfBirth`, and `weight`. The backend calculates `age` from `dateOfBirth` and `reportDate`; the client display is informative and is not trusted as an authority.

## Patient-data privacy

Sensitive fields are encrypted with AES-256-GCM using the dedicated server-side secret `PATIENT_DATA_ENCRYPTION_KEY_B64` and the versioned format `enc:v2:`. The database no longer has plaintext patient identity columns; reads for authorized workflows decrypt only in server memory. Exact patient-name search uses an HMAC blind index and does not support plaintext substring matching. Public map responses remove patient identity fields entirely.

Audit snapshots redact patient identity fields and encrypted companion values before storing JSON in `case_history`. The backup CSV is admin-only and escapes every cell correctly. The one-time migration script is `scripts/migrate-patient-encryption.mjs`; it is idempotent and must run only with the production database credentials in an approved maintenance window.

## Dashboard refresh behavior

The report page invalidates map, management, statistics, weekly trend, prediction, and risk-query caches after a successful create. Dashboard queries also refetch every 30 seconds while the page is foregrounded, so another operator's new case becomes visible without a full-page refresh. This is client-side query polling, not a server-side scheduled job.

## Operational verification

Run the following before a checkpoint:

```bash
pnpm check
pnpm test
pnpm build
```

Then use the project health check to confirm the dev server and TypeScript diagnostics are clean. Do not expose `DATABASE_URL`, `JWT_SECRET`, or patient ciphertext in logs, screenshots, or support tickets.
