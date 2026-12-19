# Validation and formatting

The **Problems** panel reports:

- sections without `]`, duplicated sections and duplicated keys (Rainmeter ignores case);
- lines that are not `Key=Value`;
- `@include` files that do not exist or that include themselves;
- keys that a `String` or an `Image` meter does not accept;
- a missing `[Rainmeter]` section in `.ini` files.

Use **Format Document** to trim keys and values. Comments, blank lines and sections stay where they are.
