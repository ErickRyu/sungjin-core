# Escalation Patterns Reference

Escalation triggers are conditions where automated verification alone is not sufficient. A human should review specific changes because mistakes in these areas have disproportionate consequences.

## Table of Contents

1. [Why Escalation Exists](#why-escalation-exists)
2. [Default Triggers](#default-triggers)
3. [Customizing Triggers](#customizing-triggers)
4. [How to Handle Escalations](#how-to-handle-escalations)

---

## Why Escalation Exists

Some changes carry outsized risk relative to their diff size. A one-line change to an auth middleware can expose every endpoint. A migration that drops a column can destroy production data. These changes deserve a human's focused attention. Not because AI cannot handle them, but because the cost of getting them wrong is too high to verify through tests alone.

The escalation system routes human attention efficiently: instead of reviewing every line, humans review only the high-stakes changes.

---

## Default Triggers

These are active even without a config file:

### Path-Based Triggers

| Pattern | Reason |
|---------|--------|
| auth/ | Authentication and authorization logic. Errors can expose or lock out users |
| middleware/ | Request pipeline changes affect all routes |
| migrations/ | Database schema changes are often irreversible in production |
| schema files | Schema definitions affect data integrity |

### File-Based Triggers

| Pattern | Reason |
|---------|--------|
| .env files | Environment config may contain secrets or alter runtime behavior |
| docker-compose files | Infrastructure changes affect deployment |
| Dockerfile | Container changes affect the build and runtime environment |
| Lock files | Lock file changes can alter the entire dependency tree |

### Content Pattern Triggers

These fire when the pattern appears in the content of a modified file:

| Pattern | Reason |
|---------|--------|
| SECRET | May indicate secret handling code |
| PASSWORD | Password logic is security-critical |
| API_KEY | API key handling affects security |
| PRIVATE_KEY | Cryptographic key handling |
| process.env | Environment variable access in Node.js |
| os.environ | Environment variable access in Python |

---

## Customizing Triggers

Add project-specific triggers in .spec-verify/config.yaml under escalation_triggers.

### Domain-Specific Examples

**E-commerce:**
- paths: payments/, checkout/, pricing/, tax/, refunds/
- patterns: stripe, charge, refund, credit_card

**Healthcare:**
- paths: phi/ (Protected Health Information), hipaa/, patient/, records/
- patterns: SSN, date_of_birth, diagnosis, prescription

**Financial:**
- paths: ledger/, transactions/, reconciliation/, audit/
- patterns: balance, transfer, withdraw, SWIFT, IBAN

---

## How to Handle Escalations

When an escalation fires during Layer 3:

1. **Report clearly**: State which file triggered which rule and why
2. **Do not block**: The implementation continues. Escalation is informational
3. **Ask for acknowledgment**: The user should explicitly confirm they have seen the flagged changes
4. **Note in report**: The final verification report shows escalation count and details

### Escalation Output Format

```
WARNING ESCALATION: 2 file(s) triggered review flags

  1. src/auth/middleware.ts
     - Path matches escalation directory: auth/
     - Content contains escalation pattern: process.env

  2. migrations/0042_add_user_role.sql
     - Path matches escalation directory: migrations/

  Action: Please review these specific changes before merging.
  These files affect authentication and database schema.
```

### False Positives

If a trigger fires but the change is benign (e.g., a comment mentioning PASSWORD in documentation), acknowledge it and move on. Over time, refine your config to reduce noise. But err on the side of over-flagging rather than under-flagging.
