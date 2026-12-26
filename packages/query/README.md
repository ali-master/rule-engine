# @usex/rule-engine-query

## SQL predicates

`const {text,values} = sql(rule)` produces a PostgreSQL WHERE expression.
Append text after WHERE and pass values separately to the driver. Numbering
starts at $1. Identifiers use a restricted flat grammar and double quotes.
Authorize fields against your own schema before translation.

All adapters target pass status with OR across routes and support nested
AND, OR and NOR. Use required non-null scalar fields with matching types,
exact string comparison and finite numeric ordering. Unsupported predicates
and dynamic references throw. Messages and selected result values are ignored.
Check database collation and precision against your engine before deployment.

## MongoDB

`const {filter,pipeline} = mongo(rule)` supports collection.find(filter)
and collection.aggregate(pipeline). The pipeline has one $match stage.
Use required scalar fields. Arrays and missing values have database-specific
comparison semantics. Explicit $eq keeps user strings literal.

## Prisma

`const where = prisma(rule)` returns a dynamic WhereInput object for
model.findMany({where}). NOR uses Prisma's NOT array. Validate field names
and types against the generated model before use. Relations and nullable
columns are outside the scalar contract.

## Drizzle ORM

`db.select().from(users).where(drizzle(rule, {age: users.age, name: users.name}))`
builds native expressions with bound parameters. Pass only allowed columns.
Unknown fields reject. The configured dialect controls quoting and encoding.

## TypeORM

`typeorm(qb, "u", rule).getMany()` appends one grouped andWhere to a
SelectQueryBuilder with alias u. Use physical column names. Identifiers go
through the builder's escape method. Existing ruleN parameters are skipped.
Keep identifier escaping enabled and authorize fields before use.

## Elasticsearch

Use `client.search({index,query:elastic(rule)})`. Map strings to exact keyword
fields, and order only numeric fields. The DSL uses filter, must_not and
should with minimum_should_match set to one. Restrict mappings to required
single-value fields.

## GraphQL

`graphql(rule,{fields:{age:"years"},operators:{gt:"_gt"},and:"_and",or:"_or",not:"_not"})`
returns a filter variable. Map each used field and operator (eq, ne, gt, gte,
lt, lte). Supply list-valued AND/OR and object-valued NOT names from your
schema. Missing mappings reject. Send the object as a variable.

## Conservative SQL pushdown

`const {where,recheck} = pushdown(rule, ["age"])` pushes supported mandatory
terms over allowed fields. A null where means fetch without filtering. OR, NOR
and route sets move only when the whole subtree translates. Always await
recheck(row) on complete candidate records before accepting them. Use matching
database and core semantics, no mutations or custom comparison overrides.
