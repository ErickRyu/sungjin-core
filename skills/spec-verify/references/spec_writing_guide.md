# Spec & Acceptance Criteria Writing Guide

This guide helps you write effective specs and acceptance criteria (AC) for the spec-verify workflow. Good ACs are the foundation — they become your tests, your verification criteria, and your definition of done.

## Table of Contents

1. [What Makes a Good AC](#what-makes-a-good-ac)
2. [BDD Format: Given/When/Then](#bdd-format)
3. [Complexity-Scaled Specs](#complexity-scaled-specs)
4. [Common Pitfalls](#common-pitfalls)
5. [Edge Case Discovery](#edge-case-discovery)
6. [Examples by Domain](#examples-by-domain)

---

## What Makes a Good AC

A good AC is:

- **Testable**: You can write a test that unambiguously passes or fails
- **Independent**: Each AC tests one behavior, not a chain of behaviors
- **Specific**: Uses concrete values, not vague descriptions
- **Complete**: Covers the happy path AND important failure modes

Bad AC:
> "The system should handle errors gracefully"

Good AC:
> "Given an API request with an invalid JSON body, When the server processes it, Then it returns HTTP 400 with a JSON error containing `{ "error": "INVALID_JSON", "message": "..." }`"

---

## BDD Format

Every AC follows Given/When/Then:

- **Given**: The precondition or setup state
- **When**: The action or event that triggers the behavior
- **Then**: The expected outcome (observable and verifiable)

Optional extensions:
- **And**: Additional conditions in any section
- **But**: Negative conditions ("But no email is sent")

```
AC-1: User login with valid credentials
  Given a registered user with email "test@example.com" and password "ValidPass123!"
  When they submit the login form with correct credentials
  Then they receive a 200 response with a valid JWT token
  And the token contains their user ID in the payload
  And the token expires in 24 hours
```

### Tips for Each Section

**Given** — Be explicit about the state:
- What data exists? (users, records, files)
- What is the system state? (server running, queue empty, cache warm)
- What permissions are in play?

**When** — One action per AC:
- Not "When they click submit and then navigate to dashboard"
- Split compound actions into separate ACs

**Then** — Observable outcomes only:
- Response codes, body contents, file changes
- Not internal state ("the variable is set to X")
- Include timing constraints if relevant ("within 200ms")

---

## Complexity-Scaled Specs

Not every task needs a 50-line spec. Scale to the risk:

### Simple (1-2 file bug fix, config change)

Inline, 2-3 ACs. No separate file needed.

```
Task: Fix off-by-one error in pagination
AC-1: Given 25 items with page_size=10, When requesting page 3, Then return items 21-25
AC-2: Given 25 items with page_size=10, When requesting page 4, Then return empty list with has_next=false
```

### Medium (new feature, API endpoint, component)

Full spec with all sections. Save to `.spec-verify/specs/`.

### Complex (architecture change, auth, migration)

Full spec + explicit domain contracts + careful escalation trigger review. Consider splitting into sub-tasks, each with its own spec.

---

## Common Pitfalls

### 1. Vague "should" statements
Bad: "The API should be fast"
Good: "Given a database with 10,000 records, When querying with a filter, Then response time is under 200ms at p95"

### 2. Testing implementation, not behavior
Bad: "The function should use a HashMap internally"
Good: "Given 1000 lookups, When searching by key, Then all lookups succeed and total time is under 50ms"

### 3. Missing failure cases
If you only test happy paths, bugs hide in error handling. For every happy-path AC, ask: "What happens when this goes wrong?"

### 4. Compound ACs
Bad: "When the user signs up, they get a welcome email, their profile is created, and they're redirected to the dashboard"
Good: Split into 3 ACs — one for email, one for profile creation, one for redirect.

### 5. Untestable conditions
Bad: "The code should be clean and maintainable"
This isn't an AC — it's a style preference. Guardrails (Layer 1) handle this via linters.

---

## Edge Case Discovery

When writing ACs, systematically explore:

### Boundary Values
- Zero, one, max, max+1
- Empty strings, very long strings
- Minimum/maximum dates
- Negative numbers (when positives expected)

### State Transitions
- What happens on double-submit?
- What if the resource was deleted mid-operation?
- Concurrent access — two users editing the same record

### Input Variations
- Unicode characters, emoji, RTL text
- Special characters in fields (', ", <, >, &)
- Very large payloads
- Missing optional fields vs null vs empty string

### Network/System
- Request timeout during processing
- Database connection lost
- Disk full when writing

### Authorization
- Accessing another user's resource
- Expired token
- Insufficient permissions for specific action

---

## Examples by Domain

### REST API Endpoint

```
## Problem Statement
Add a PATCH /api/users/:id endpoint for profile updates.

## Acceptance Criteria

AC-1: Successful partial update
  Given an authenticated user with id "user-123"
  When they PATCH /api/users/user-123 with { "name": "New Name" }
  Then the response is 200 with the updated user object
  And only the "name" field is changed
  And "updated_at" is set to the current timestamp

AC-2: Cannot update another user's profile
  Given an authenticated user with id "user-123"
  When they PATCH /api/users/user-456 with { "name": "Hacked" }
  Then the response is 403 Forbidden

AC-3: Invalid field type
  Given an authenticated user with id "user-123"
  When they PATCH /api/users/user-123 with { "age": "not-a-number" }
  Then the response is 400 with validation error details

AC-4: Nonexistent user
  Given an authenticated user with id "user-123"
  When they PATCH /api/users/nonexistent-id with { "name": "Test" }
  Then the response is 404

## Constraints
- Response time < 100ms at p95
- Must validate all fields against schema before applying update

## Edge Cases
- Sending an empty body {} — should return 200 with no changes
- Sending read-only fields (id, created_at) — should be silently ignored or return 400
```

### Frontend Component

```
## Problem Statement
Create a search input with debounced autocomplete suggestions.

## Acceptance Criteria

AC-1: Suggestions appear after typing
  Given the search input is focused and empty
  When the user types "rea" and waits 300ms
  Then a dropdown appears with suggestions matching "rea*"

AC-2: Debounce prevents excessive requests
  Given the search input is focused
  When the user types "r", "re", "rea" in quick succession (< 300ms between keystrokes)
  Then only one API request is made (for "rea")

AC-3: Keyboard navigation
  Given suggestions are visible
  When the user presses ArrowDown twice and then Enter
  Then the third suggestion (index 2) is selected
  And the search input value is set to the selected suggestion text

AC-4: Empty state
  Given the search input has "xyznonexistent" typed
  When suggestions load and return empty
  Then a "No results found" message is shown

AC-5: Loading state
  Given the search input has text and suggestions are loading
  Then a spinner/skeleton is shown in the dropdown area

## Constraints
- Debounce: 300ms
- Max suggestions shown: 10
- Accessible: arrow keys, escape to close, screen reader labels
```

### Bug Fix

```
Task: Fix: CSV export crashes when a cell contains a comma

AC-1: Given a record where the "name" field is "Smith, John"
      When exporting to CSV
      Then the field is wrapped in double quotes: "Smith, John"

AC-2: Given a record where the "bio" field contains a double quote: He said "hello"
      When exporting to CSV
      Then the quote is escaped: "He said ""hello"""

AC-3: Given 10,000 records with various special characters
      When exporting to CSV
      Then the export completes without error
      And the file can be opened correctly in Excel
```
