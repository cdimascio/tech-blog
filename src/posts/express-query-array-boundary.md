---
title: "The 21st query parameter changed the shape of my array"
date: "2026-12-27"
slug: "express-query-array-boundary"
description: "A compatibility test for Express and qs that catches a change from an ordered array to a numeric-keyed object."
tags: ["Express", "OpenAPI", "JavaScript"]
---

A request with two filters worked. So did a request with twenty. At twenty-one the values were still there, in order, but the validator saw an object where the schema expected an array.

This is the boundary behind [express-openapi-validator #1320](https://github.com/cdimascio/express-openapi-validator/pull/1320). It’s a good example of how to test backward compatibility when a library sits between a web framework and an application.

## Isolate the parser

Take a nested query parameter with repeated values, such as `filter[a]=red&filter[a]=blue`. With the simple Express query parser, the bracket characters can remain part of the key. The middleware needs to reconstruct the nested object for this parameter.

To reproduce the shape change, try this in a scratch project with `qs@6.17.2`, the version used for the results below.

```js
const qs = require('qs')

for (const key of ['filter[a]', 'filter[a][]']) {
  for (const count of [20, 21, 22]) {
    const values = Array.from({ length: count }, (_, i) => 'v' + i)
    const query = values.map(v => key + '=' + v).join('&')
    const result = qs.parse(query).filter.a
    console.log(key, count, Array.isArray(result), Object.keys(result).length)
  }
}
```

Both spellings produced the same result in this experiment.

| Values sent | Array with defaults? | Keys retained | Array with arrayLimit set to count? |
| --- | --- | --- | --- |
| 20 | Yes | 20 | Yes |
| 21 | No | 21 | Yes |
| 22 | No | 22 | Yes |

A check on the number of keys passes in every row. Even reading the first element with `result[0]` works on either shape. Try calling `result.map(...)` and the difference becomes obvious.

## Keep the change local

The simple parser has already collected the repeated values. That gives the middleware a useful piece of information before it calls the second parser. It knows how many entries it needs to represent for this key.

Here’s the decision in the [parameter mutator](https://github.com/cdimascio/express-openapi-validator/blob/04717094041e0627a4496e9f17c20c579d608e82/src/middlewares/parsers/req.parameter.mutator.ts), extracted into a small function.

```js
function optionsFor(key, value) {
  if (!Array.isArray(value) || value.length <= 20) return undefined
  if (/\[\d+\]/.test(key)) return undefined
  return { arrayLimit: value.length }
}
```

The numeric-index check matters. A client sending an explicit index is making a different request from a client repeating a key. The number of values collected for the latter tells us nothing about how to interpret the former. Changing the parser defaults globally would couple those decisions.

This change also can’t recover entries dropped before the middleware sees them. If you’re debugging a missing value, compare what entered the first parser with what reached the validator.

## Turn the example into a compatibility test

At the HTTP boundary, build the raw query yourself. Letting a test client serialize a JavaScript object can silently switch the bracket notation you intended to cover.

```js
const assert = require('node:assert/strict')

async function checkFilter(request, path, key, count) {
  const values = Array.from({ length: count }, (_, i) => 'v' + i)
  const query = values.map(v => key + '=' + v).join('&')
  const response = await request.get(path + '?' + query).expect(200)
  assert.deepStrictEqual(response.body.filter, { a: values })
}
```

This helper assumes a fixture route that echoes the validated filter. Run it for both spellings. Keep the twenty-value case alongside twenty-one. It protects the path that was already working. Using distinct values makes a reordering visible too.

When reviewing a parser change, I start with three questions. Which layer changed the shape? Which inputs should keep their old behavior? What does the application actually receive? In this case the answer to the last question is a stronger release check than the HTTP status alone.
