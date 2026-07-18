# How To Study This Codebase

Recommended study method:

1. Start with the architecture docs before reading implementation files.
2. Understand the domain language before focusing on frameworks.
3. Trace one user action end-to-end, such as "submit purchase request."
4. Notice where validation, permissions, workflow transitions, persistence, and UI responsibilities are separated.
5. Compare what was built with the rejected options in the architecture notes.

Questions to ask while studying:

- Where does a request change state?
- Where does the system decide who can act?
- Where are audit events created?
- Which files are orchestration layers versus reusable domain logic?
- What would I have done differently if I were building this from scratch?

