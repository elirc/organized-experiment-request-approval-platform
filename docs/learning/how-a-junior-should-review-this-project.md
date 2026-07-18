# How A Junior Should Review This Project

When reviewing this codebase, do not only ask "does it work?"

Also ask:

- Is business logic hidden in the wrong place?
- Is permission logic duplicated?
- Does this change make future request types harder to add?
- Are statuses and workflow transitions explicit and understandable?
- Are side effects such as audit logs and notifications handled consistently?
- Can I trace this feature without reading the whole app?

Common junior review mistakes:

- focusing too much on component styling and too little on business rules
- approving complex status logic without asking for transition tests
- missing duplicated permission checks because they "look small"
- not asking how a feature will behave when requirements change

What stronger reviewers notice:

- whether the change preserves architectural boundaries
- whether naming communicates intent
- whether domain concepts are leaking into generic utilities
- whether future maintenance cost is quietly increasing

