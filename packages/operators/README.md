# Phase 21 — @usex/rule-engine-operators

Build core, then run `bun run test:unit` and `bun run build` in this directory.

```ts
import { registerExtras, withinRadius } from "@usex/rule-engine-operators";
registerExtras();
const check = {
  field: "location",
  operator: withinRadius,
  value: { center: [0, 0], km: 5 },
};
```

Register once at startup before validating policies. Existing names are preserved. Each camelCase export is the wire name typed for the core constraint interface. Invalid operand shapes fail the predicate. All operators return booleans. Use trusted configuration and bound input sizes.

## Operations

- **within-radius** — Compare [longitude, latitude] to a center point with an inclusive km radius.

- **inside-polygon** — Test a point against one ring of at least three longitude/latitude pairs. Includes edges.

- **distance-between** — Require distance to the provided point to be within inclusive min and max kilometers.

- **currency-equals** — Compare amount and uppercase three-letter currency without conversion. Prefer decimal strings.

- **percentage-of** — Require the field to equal base times percent divided by 100. Uses decimal.js arithmetic with its default precision.

- **decimal-between** — Compare a signed decimal number or string with an inclusive [min, max] pair.

- **is-weekend** — Check an ISO calendar date against UTC weekdays. Sunday is 0. Defaults to Saturday and Sunday. Supply [5] for Friday.

- **is-holiday** — Check YYYY-MM-DD against a supplied list of holiday dates. No implicit regional calendar.

- **within-last** — Check a timestamp in epoch milliseconds within (now − duration, now].

- **age-between** — Compare completed calendar years to inclusive min and max on an ISO asOf date. February 29 birthdays advance March 1 in non-leap years.

- **ip-in-cidr** — Check whether an IPv4 or IPv6 address belongs to the supplied same-family CIDR.

- **is-ipv6** — Accept IPv6 address strings. Omit the comparison value.

- **is-private-ip** — Check private IPv4 or unique-local IPv6 ranges. Loopback and link-local are separate categories.

- **some** — Match when at least one object contains every supplied scalar property with strict equality.

- **every** — Require every object to match all supplied scalar properties. An empty array passes.

- **filter** — Filter objects by where and compare the selected array to expected using ordered deep equality.

- **count-where** — Require exactly count objects satisfying the supplied where properties.

- **sum-where** — Sum the named decimal field for rows matching where, then compare to total. Missing matched amounts fail.

- **average** — Require the mean of a nonempty numeric array to fall within inclusive min and max.

- **median** — Compare the median of a nonempty numeric array to inclusive min and max.

- **percentile** — Check a percentile from 0 to 100 against inclusive min and max using the simple-statistics quantile convention.

- **standard-deviation** — Compare population standard deviation to inclusive min and max.

- **fuzzy-match** — Match normalized Levenshtein similarity of at least 0.8. Inputs are case sensitive and limited to 4096 UTF-16 code units.

- **similarity** — Compare normalized similarity to a minimum in [0, 1] using the target string to.

- **levenshtein-distance** — Allow at most max edits to the target string to.

- **semver-satisfies** — Check a semantic version against an npm semver range with default prerelease handling.

- **version-greater-than** — Check strict semantic version precedence.

- **matches-schema** — Validate a JSON value against a trusted synchronous draft-07 schema. Invalid schemas fail. Do not accept schemas from untrusted authors.

Async schemas are rejected before evaluation. Per-check compiled schema entries are discarded after use.

- **deep-equals** — Compare JSON values recursively without relying on object key order. Array order matters.

- **has-keys** — Check for every supplied own property, including properties with zero or false values.

- **iran-national-code** — Check ten ASCII digits using Persian Tools national ID validation. No identity lookup.

- **iran-iban** — Validate an uppercase IR prefix and 24 digits using Persian Tools. No bank lookup.

- **iran-mobile** — Check Iranian mobile format using the 09 or +989 prefix and Persian Tools. No ownership verification.

- **jalali-date** — Validate Jalali YYYY-MM-DD strings with ASCII digits, including leap-year checks.
