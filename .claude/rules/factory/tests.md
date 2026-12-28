---
paths:
  - "**/*.test.*"
  - "**/*.spec.*"
  - "**/test/**"
  - "**/tests/**"
---

# Tests

- A test for a fix is red without the fix. See it fail once before you trust it.
- Test through the interface that callers use, so that a refactoring leaves the test alone.
- Fake what is slow, paid or on the network. Everything else is real, with temporary folders for files.
- Made-up secrets are plain words such as `correct-horse/batteries`. Scanners read every commit, so a later fix is too late.
- When code moves, break each connection between the moved parts once and see a test fail. If none does, add one.
