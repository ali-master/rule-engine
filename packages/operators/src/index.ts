import {
  RuleEngine,
  registerCustomOperator,
  operatorRegistry,
  OperatorCategory,
} from "@usex/rule-engine";
import type { OperatorsType, OperatorFactory } from "@usex/rule-engine";
import { z } from "zod";

import { distance } from "@turf/distance";

import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";

import { Decimal } from "decimal.js";

import ipaddr from "ipaddr.js";

import equal from "fast-deep-equal";

import {
  quantile,
  mean,
  median as computeMedian,
  standardDeviation as computeDeviation,
} from "simple-statistics";

import { distance as editDistance } from "fastest-levenshtein";

import semver from "semver";

import Ajv from "ajv";

import {
  verifyIranianNationalId,
  isShebaValid,
  isPhoneNumberValid,
} from "@persian-tools/persian-tools";

import { isValidJalaaliDate } from "jalaali-js";

const definitions = new Map<OperatorsType, OperatorFactory>();
function define<A, B>(
  name: string,
  description: string,
  input: z.ZodType<A>,
  parameter: z.ZodType<B>,
  test: (actual: A, expected: B) => boolean,
): OperatorsType {
  const key = name as OperatorsType;
  definitions.set(key, () => ({
    metadata: {
      name: key,
      description,
      displayName: name.replaceAll("-", " "),
      category: OperatorCategory.COMPARISON,
      acceptedFieldTypes: ["any"],
      expectedValueType: "any",
      requiresValue: !parameter.safeParse(undefined).success,
      example: description,
    },
    validate: () => ({ isValid: true }),
    evaluate: ({ fieldValue, constraintValue }) => {
      const actual = input.safeParse(fieldValue);
      const expected = parameter.safeParse(constraintValue);
      return (
        actual.success && expected.success && test(actual.data, expected.data)
      );
    },
  }));
  return key;
}
export function registerExtras() {
  RuleEngine.getInstance();
  for (const [name, factory] of definitions)
    if (!operatorRegistry.has(name)) registerCustomOperator(factory);
}
const point = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
]);
export const withinRadius = define(
  "within-radius",
  "Compare [longitude, latitude] to a center point with an inclusive km radius.",
  point,
  z.object({ center: point, km: z.number().nonnegative() }),
  (p, v) => distance(p, v.center) <= v.km,
);
export const insidePolygon = define(
  "inside-polygon",
  "Test a point against one ring of at least three longitude/latitude pairs. Includes edges.",
  point,
  z.array(point).min(3),
  (p, ring) =>
    booleanPointInPolygon(p, {
      type: "Polygon",
      coordinates: [[...ring, ring[0]]],
    }),
);

export const distanceBetween = define(
  "distance-between",
  "Require distance to the provided point to be within inclusive min and max kilometers.",
  point,
  z.object({
    to: point,
    min: z.number().nonnegative(),
    max: z.number().nonnegative(),
  }),
  (p, v) => {
    const km = distance(p, v.to);
    return km >= v.min && km <= v.max;
  },
);
const decimal = z.union([z.number(), z.string().regex(/^-?\d+(?:\.\d+)?$/)]);
const money = z.object({
  amount: decimal,
  currency: z.string().regex(/^[A-Z]{3}$/),
});
export const currencyEquals = define(
  "currency-equals",
  "Compare amount and uppercase three-letter currency without conversion. Prefer decimal strings.",
  money,
  money,
  (a, b) => a.currency === b.currency && new Decimal(a.amount).eq(b.amount),
);

export const percentageOf = define(
  "percentage-of",
  "Require the field to equal base times percent divided by 100. Uses decimal.js arithmetic with its default precision.",
  decimal,
  z.object({ base: decimal, percent: decimal }),
  (a, v) => new Decimal(v.base).mul(v.percent).div(100).eq(a),
);

export const decimalBetween = define(
  "decimal-between",
  "Compare a signed decimal number or string with an inclusive [min, max] pair.",
  decimal,
  z.tuple([decimal, decimal]),
  (a, [min, max]) => new Decimal(a).gte(min) && new Decimal(a).lte(max),
);

const day = z.iso.date();
export const isWeekend = define(
  "is-weekend",
  "Check an ISO calendar date against UTC weekdays. Sunday is 0. Defaults to Saturday and Sunday. Supply [5] for Friday.",
  day,
  z.array(z.number().int().min(0).max(6)).optional(),
  (date, days) => (days ?? [0, 6]).includes(new Date(date).getUTCDay()),
);

export const isHoliday = define(
  "is-holiday",
  "Check YYYY-MM-DD against a supplied list of holiday dates. No implicit regional calendar.",
  day,
  z.array(day),
  (date, holidays) => holidays.includes(date),
);

export const withinLast = define(
  "within-last",
  "Check a timestamp in epoch milliseconds within (now − duration, now].",
  z.number(),
  z.object({ now: z.number(), duration: z.number().positive() }),
  (t, v) => t > v.now - v.duration && t <= v.now,
);

export const ageBetween = define(
  "age-between",
  "Compare completed calendar years to inclusive min and max on an ISO asOf date. February 29 birthdays advance March 1 in non-leap years.",
  day,
  z.object({
    asOf: day,
    min: z.number().int().nonnegative(),
    max: z.number().int().nonnegative(),
  }),
  (birth, v) => {
    const age =
      Number(v.asOf.slice(0, 4)) -
      Number(birth.slice(0, 4)) -
      Number(v.asOf.slice(5) < birth.slice(5));
    return age >= v.min && age <= v.max;
  },
);
const address = z.union([z.ipv4(), z.ipv6()]);
export const ipInCidr = define(
  "ip-in-cidr",
  "Check whether an IPv4 or IPv6 address belongs to the supplied same-family CIDR.",
  address,
  z.string(),
  (a, range) => {
    if (!ipaddr.isValidCIDR(range)) return false;
    const [network, bits] = ipaddr.parseCIDR(range);
    const parsed = ipaddr.parse(a);
    return parsed.kind() === network.kind() && parsed.match(network, bits);
  },
);

export const isIpv6 = define(
  "is-ipv6",
  "Accept IPv6 address strings. Omit the comparison value.",
  z.ipv6(),
  z.undefined(),
  () => true,
);

export const isPrivateIp = define(
  "is-private-ip",
  "Check private IPv4 or unique-local IPv6 ranges. Loopback and link-local are separate categories.",
  address,
  z.undefined(),
  (a) => ["private", "uniqueLocal"].includes(ipaddr.parse(a).range()),
);

const row = z.record(z.string(), z.unknown());
const rows = z.array(row);
const where = z
  .record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))
  .refine((x) => Object.keys(x).length > 0);
function matches(
  item: Record<string, unknown>,
  query: Record<string, unknown>,
) {
  return Object.entries(query).every(
    ([key, v]) => Object.hasOwn(item, key) && item[key] === v,
  );
}
export const some = define(
  "some",
  "Match when at least one object contains every supplied scalar property with strict equality.",
  rows,
  where,
  (items, query) => items.some((row) => matches(row, query)),
);

export const every = define(
  "every",
  "Require every object to match all supplied scalar properties. An empty array passes.",
  rows,
  where,
  (items, query) => items.every((row) => matches(row, query)),
);
export const filter = define(
  "filter",
  "Filter objects by where and compare the selected array to expected using ordered deep equality.",
  rows,
  z.object({ where, expected: rows }),
  (items, v) =>
    equal(
      items.filter((row) => matches(row, v.where)),
      v.expected,
    ),
);

export const countWhere = define(
  "count-where",
  "Require exactly count objects satisfying the supplied where properties.",
  rows,
  z.object({ where, count: z.number().int().nonnegative() }),
  (items, v) => items.filter((row) => matches(row, v.where)).length === v.count,
);

export const sumWhere = define(
  "sum-where",
  "Sum the named decimal field for rows matching where, then compare to total. Missing matched amounts fail.",
  rows,
  z.object({ where, field: z.string(), total: decimal }),
  (items, v) => {
    let sum = new Decimal(0);
    for (const item of items) {
      if (!matches(item, v.where)) continue;
      const amount = decimal.safeParse(item[v.field]);
      if (!amount.success) return false;
      sum = sum.plus(amount.data);
    }
    return sum.eq(v.total);
  },
);
const numbers = z.array(z.number()).min(1);
const interval = z.object({ min: z.number(), max: z.number() });
function inRange(value: number, bounds: { min: number; max: number }) {
  return value >= bounds.min && value <= bounds.max;
}
export const average = define(
  "average",
  "Require the mean of a nonempty numeric array to fall within inclusive min and max.",
  numbers,
  interval,
  (values, v) => inRange(mean(values), v),
);
export const median = define(
  "median",
  "Compare the median of a nonempty numeric array to inclusive min and max.",
  numbers,
  interval,
  (values, v) => inRange(computeMedian(values), v),
);
export const percentile = define(
  "percentile",
  "Check a percentile from 0 to 100 against inclusive min and max using the simple-statistics quantile convention.",
  numbers,
  interval.extend({ percentile: z.number().min(0).max(100) }),
  (values, v) => inRange(quantile(values, v.percentile / 100), v),
);
export const standardDeviation = define(
  "standard-deviation",
  "Compare population standard deviation to inclusive min and max.",
  numbers,
  interval,
  (values, v) => inRange(computeDeviation(values), v),
);
const text = z.string().max(4096);
function fuzzy(a: string, b: string) {
  return 1 - editDistance(a, b) / Math.max(1, a.length, b.length);
}
export const fuzzyMatch = define(
  "fuzzy-match",
  "Match normalized Levenshtein similarity of at least 0.8. Inputs are case sensitive and limited to 4096 UTF-16 code units.",
  text,
  text,
  (a, b) => fuzzy(a, b) >= 0.8,
);

export const similarity = define(
  "similarity",
  "Compare normalized similarity to a minimum in [0, 1] using the target string to.",
  text,
  z.object({ to: text, min: z.number().min(0).max(1) }),
  (a, v) => fuzzy(a, v.to) >= v.min,
);

export const levenshteinDistance = define(
  "levenshtein-distance",
  "Allow at most max edits to the target string to.",
  text,
  z.object({ to: text, max: z.number().int().nonnegative() }),
  (a, v) => editDistance(a, v.to) <= v.max,
);
const version = z.string().refine((value) => semver.valid(value) !== null);
export const semverSatisfies = define(
  "semver-satisfies",
  "Check a semantic version against an npm semver range with default prerelease handling.",
  version,
  z.string(),
  (a, range) => semver.satisfies(a, range),
);

export const versionGreaterThan = define(
  "version-greater-than",
  "Check strict semantic version precedence.",
  version,
  version,
  (a, b) => semver.gt(a, b),
);
const validator = new Ajv({ addUsedSchema: false });
export const matchesSchema = define(
  "matches-schema",
  "Validate a JSON value against a trusted synchronous draft-07 schema. Invalid schemas fail. Do not accept schemas from untrusted authors.",
  z.json(),
  row,
  (a, b) => {
    try {
      if (b.$async) return false;
      return validator.validate(b, a) === true;
    } catch {
      return false;
    } finally {
      validator.removeSchema(b);
    }
  },
);

export const deepEquals = define(
  "deep-equals",
  "Compare JSON values recursively without relying on object key order. Array order matters.",
  z.json(),
  z.json(),
  (a, b) => equal(a, b),
);

export const hasKeys = define(
  "has-keys",
  "Check for every supplied own property, including properties with zero or false values.",
  row,
  z.array(z.string()).min(1),
  (obj, keys) => keys.every((key) => Object.hasOwn(obj, key)),
);
export const iranNationalCode = define(
  "iran-national-code",
  "Check ten ASCII digits using Persian Tools national ID validation. No identity lookup.",
  z.string().regex(/^\d{10}$/),
  z.undefined(),
  (a) => verifyIranianNationalId(a),
);
export const iranIban = define(
  "iran-iban",
  "Validate an uppercase IR prefix and 24 digits using Persian Tools. No bank lookup.",
  z.string().regex(/^IR\d{24}$/),
  z.undefined(),
  (a) => isShebaValid(a),
);
export const iranMobile = define(
  "iran-mobile",
  "Check Iranian mobile format using the 09 or +989 prefix and Persian Tools. No ownership verification.",
  z.string().regex(/^(?:0|\+98)9\d{9}$/),
  z.undefined(),
  (a) => isPhoneNumberValid(a),
);
export const jalaliDate = define(
  "jalali-date",
  "Validate Jalali YYYY-MM-DD strings with ASCII digits, including leap-year checks.",
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  z.undefined(),
  (a) => {
    const [year, month, date] = a.split("-").map(Number);
    return isValidJalaaliDate(year, month, date);
  },
);
