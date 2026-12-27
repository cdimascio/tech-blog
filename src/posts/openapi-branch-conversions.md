---
title: "When an OpenAPI branch fails, what happens to its conversions?"
date: "2026-12-27"
slug: "openapi-branch-conversions"
description: "Trace a string through allOf, anyOf and oneOf in express-openapi-validator and see why a failed branch needs an undo log."
tags: ["OpenAPI", "Express", "JavaScript"]
---

An API accepts a query parameter containing `" foo "`. One step trims it. Another uppercases it, then fails a check. A fallback accepts the string. Finally, a formatter adds an exclamation point. Should the handler receive `"FOO!"`, `" foo !"`, or `"foo!"`?

In express-openapi-validator the answer for this example is `"foo!"`. The subtlety is that two parts of the validator need different views of the same value.

## The input and the result

Here’s a reduced version of a [regression test in the validator](https://github.com/cdimascio/express-openapi-validator/pull/1319). The custom formats below use deserializers registered with the middleware. The names have no built-in transformation behavior in OpenAPI.

```js
const serDes = [
  { format: 'trim', deserialize: s => s.trim() },
  { format: 'upper', deserialize: s => s.toUpperCase() },
  { format: 'suffix', deserialize: s => s + '!' }
]

const schema = {
  allOf: [
    { type: 'string', format: 'trim' },
    { anyOf: [
      { allOf: [
        { type: 'string', format: 'upper' },
        { pattern: '^x' }
      ] },
      { type: 'string' }
    ] },
    { type: 'string', format: 'suffix' }
  ]
}
```

Follow the pending value through the implementation. The order here describes this middleware’s conversion behavior. Schema composition by itself doesn’t define a general-purpose transformation pipeline.

| Step | Pending value | Why |
| --- | --- | --- |
| Outer trim | `"foo"` | Leading and trailing spaces are gone |
| First alternative | `"FOO"` | Uppercase sees the trimmed string |
| Pattern fails | `"foo"` | Undo the work of this alternative |
| Fallback | `"foo"` | The input passes the string check |
| Suffix | `"foo!"` | Continue from the last surviving conversion |

Clearing the entire pending value on failure loses the trim. Keeping the most recent write leaks the uppercase conversion. Both bugs can produce a successful HTTP response. A test that checks only the status would miss them.

## Why defer the write?

Consider a second schema. This time a pattern requires a leading space.

```js
const schema = {
  allOf: [
    { type: 'string', format: 'trim' },
    { type: 'string', format: 'upper', pattern: '^ ' }
  ]
}
```

The original input passes the pattern. If trim writes directly into the request, the pattern can see a string with no leading space and reject a valid request. Yet the uppercase deserializer should still receive the trimmed value. Deferring the write lets both conditions hold.

Inside [PendingConversions](https://github.com/cdimascio/express-openapi-validator/blob/0d2da861c1c2cd92a73dd54f4b77fbb00b0578f1/src/framework/ajv/index.ts), each conversion records the previous entry for that location. A branch saves the log length when it starts. Rolling back pops later entries and restores their predecessors. When validation succeeds, the middleware can apply the surviving results to the request.

## Why oneOf needs another rule

Suppose one alternative trims a string and another accepts only strings with surrounding spaces. For `" foo "`, both alternatives can succeed independently. That’s an error because exactly one must match. If the second alternative inherits the first one's trim, it can fail for the wrong reason and make the whole request appear valid.

The validator tracks the start of the group and the current branch. That lets a conversion look past a sibling’s writes while retaining an outer conversion. A trim performed before entering the group is still visible inside it.

## What I check in a regression test

I want one assertion on acceptance and another on the exact value delivered to the handler. I also run the case with two array parameters. If both have an item at index zero, a cache keyed only by index can mix up the parameters. In this implementation each array has its own index table.

The smallest useful test input here is a lowercase word wrapped in spaces. Give it a little thought before replacing it with a cleaner fixture. Uppercase input hides one bug. Removing the spaces hides another.
