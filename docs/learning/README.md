# Learning Documentation

This folder exists so the project can be studied, reviewed, and revisited later.

Use these docs to answer questions like:

- How should I read this codebase without getting lost?
- Which files matter most?
- Where does business logic belong?
- How do I review a change in a workflow-heavy application?
- What should I pay attention to as a junior engineer?

Recommended starting points:

- [how-to-study-this-codebase.md](../../docs/learning/how-to-study-this-codebase.md)
- [file-reading-order.md](../../docs/learning/file-reading-order.md)
- [build-journal.md](../../docs/learning/build-journal.md)
- [pr-slices.md](../../docs/learning/pr-slices.md)


## What each learning doc now contains

| File | Use it for |
| --- | --- |
| `how-to-study-this-codebase.md` | A one-day study plan, a full trace of "submit a purchase request" with line numbers, and a Goal/Check ladder |
| `file-reading-order.md` | The 13-file order, with what to look for at each stop and verified line ranges |
| `how-a-junior-should-review-this-project.md` | The review questions, answered against this codebase, plus a senior review table |
| `feature-slices.md` | Each planned slice mapped to its files, its status in the code, and its known gaps |
| `pr-slices.md` | The historical PR slices, plus what a reviewer should have caught in each |
| `build-journal.md` | The original journal, plus a retrospective that checks its claims against the code |

The verified findings these docs refer to (F1-F14) are listed once, in `../architecture/README.md`.

## Ground rules used when these docs were revised

- Every `file:line` reference was checked with `grep -n` or `cat -n` against the current source.
- "Reproduced" means the logic was copied into a scratch Node script and run. "Traced" means it was followed by hand.
- The repository's own test suite was not run during the revision, because `node_modules` is not checked in. Statements about which tests pass or fail are therefore marked as traced.
