# Test and coverage report

The test runs below used Go 1.24.6, Node.js 24.24.0 and Vitest 4.1.12 on Linux. Reproduction commands are in the [README](README.md#tests-and-coverage).

## Go

All five top-level tests passed, including the table-driven cases. `go test -race -coverprofile=coverage.out ./...` and `go vet ./...` both passed.

| File | Statement coverage |
| --- | ---: |
| `api.go` | 100.0% |
| `calculator.go` | 100.0% |
| `main.go` | 0.0% |
| **Total** | **91.4% (64/70)** |

Tests exercise all operations, zero and missing operands, non-real results, overflow, content types, invalid and oversized bodies, interrupted reads, status codes, JSON responses and static file routing. The process entry point that parses flags and opens a listening socket is outside the unit tests.

## React and TypeScript

All 20 tests passed in three test files. Vitest used V8 coverage, jsdom and React Testing Library.

| Source file | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| `App.tsx` | 87.50% | 85.71% | 81.25% | 89.74% |
| `History.tsx` | 100% | 100% | 100% | 100% |
| `Keypad.tsx` | 100% | 92.30% | 100% | 100% |
| `api.ts` | 100% | 100% | 100% | 100% |
| `calculator.ts` | 100% | 100% | 100% | 100% |
| **Total** | **95.48% (127/133)** | **95.86% (139/145)** | **90.90% (30/33)** | **96.15% (100/104)** |

Tests cover input editing, keyboard and pointer interaction, API request bodies, error recovery, delayed responses, result precision, copying and history. Fetch is mocked to isolate the UI. The React mount file, test setup and test files are excluded. Clipboard failure and some dialog interactions remain outside this unit suite.

## Integration checks

The production React build ran against the Go service in Chromium. The checks included all seven operations, error recovery after division by zero, rapid chained input and switching from mouse to keyboard. Layout checks used viewport widths of 320, 375, 414, 701, 768 and 1280 pixels. These checks are separate from the coverage figures.

The Dockerfile was not run locally because the test environment had no Docker runtime.
