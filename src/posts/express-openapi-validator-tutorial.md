---
title: "Validate requests and responses in Node.js with Express 5 and OpenAPI 3.1"
date: "2026-12-31"
slug: "express-openapi-validator-tutorial"
description: "Use express-openapi-validator to catch bad requests and a subtler bug in a Pets API that returns a private field in an HTTP 200 response."
tags: ["OpenAPI", "Express", "Node.js", "JavaScript"]
---

In [my 2019 tutorial](https://medium.com/gitconnected/build-an-api-with-node-js-4573d3520cf), I used a Pets API to show how to reject a request like `GET /v1/pets?limit=-1`. Seven years later, I’d start with a request that’s perfectly fine.

```sh
curl 'http://localhost:3000/v1/pets/1'
```

```json
{"id":1,"name":"Milo","intakeNote":"Call the foster family first"}
```

The pet exists. The ID is correct. The server returns `200 OK`. And we just sent someone an internal note.

It’s an easy bug to introduce. You add a column to a table and a route that’s been calling `res.json(pet)` for years suddenly has a different public API. Every request validation test still passes.

Let’s rebuild the same three routes with [express-openapi-validator](https://github.com/cdimascio/express-openapi-validator) and make that bug reproducible. We’ll use one OpenAPI document to check what the client sends **and what our code sends back**.

## Set up the example

I tested this with Node.js 24, Express 5.2.1 and express-openapi-validator 5.9.2. The middleware also supports Express 4 and OpenAPI 3.0, so you can add it to an existing app.

```sh
mkdir pets-api
cd pets-api
npm init -y
npm install express@5.2.1 express-openapi-validator@5.9.2
```

## Decide who owns each field

The client supplies a name. The server assigns an ID. The shelter keeps its intake note private. That gives us two small schemas, `NewPet` and `Pet`. Both the list and the individual lookup will reuse `Pet`.

Save this as `openapi.yaml`.

```yaml
openapi: 3.1.0
info:
  title: Pets API
  version: 1.0.0
servers:
  - url: /v1
paths:
  /pets:
    get:
      parameters:
        - in: query
          name: limit
          required: true
          schema: { type: integer, minimum: 1, maximum: 100 }
      responses:
        '200':
          description: Matching pets
          content:
            application/json:
              schema:
                type: array
                items: { $ref: '#/components/schemas/Pet' }
    post:
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: '#/components/schemas/NewPet' }
      responses:
        '201':
          description: Created pet
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Pet' }
  /pets/{id}:
    get:
      parameters:
        - in: path
          name: id
          required: true
          schema: { type: integer, minimum: 1 }
      responses:
        '200':
          description: A single pet
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Pet' }
        '404':
          description: Pet not found
components:
  schemas:
    NewPet:
      type: object
      additionalProperties: false
      required: [name]
      properties:
        name: { type: string, minLength: 1 }
    Pet:
      type: object
      additionalProperties: false
      required: [id, name]
      properties:
        id: { type: integer, minimum: 1 }
        name: { type: string, minLength: 1 }
```

The most important line here is `additionalProperties: false`. Try reading the example response again. Does it have every required property? Yes. Do they have the right types? Yes. Without that extra line on `Pet`, the response with the private note passes validation.

On `NewPet`, the same line prevents a client from supplying its own `id`. Closing a schema also means adding a public field requires a deliberate change to the spec. That’s a trade I’m happy to make here.

## Install the middleware

Save this as `app.cjs`. I’ve left the bug in the lookup route so we can see what happens.

```js
const express = require('express')
const OpenApiValidator = require('express-openapi-validator')

const app = express()
const pets = [
  { id: 1, name: 'Milo', intakeNote: 'Call the foster family first' }
]

function publicPet({ id, name }) {
  return { id, name }
}

app.use(express.json())
app.use(OpenApiValidator.middleware({
  apiSpec: './openapi.yaml',
  validateRequests: true,
  validateResponses: true
}))

app.get('/v1/pets', (req, res) => {
  res.json(pets.slice(0, req.query.limit).map(publicPet))
})

app.post('/v1/pets', (req, res) => {
  const pet = { id: pets.length + 1, name: req.body.name }
  pets.push(pet)
  res.status(201).json(publicPet(pet))
})

app.get('/v1/pets/:id', (req, res) => {
  const pet = pets.find(p => p.id === Number(req.params.id))
  if (!pet) return res.status(404).end()
  res.json(pet) // Deliberate bug
})

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  const status = err.status || 500
  if (status >= 500) {
    console.error(err.message)
    return res.status(status).json({ message: 'Internal server error' })
  }
  res.status(status).json({ message: err.message, errors: err.errors })
})

app.listen(3000)
```

Order matters. Express parses the JSON body first. The validator matches the operation and checks the request before the route runs. With response validation enabled, it also checks the JSON passed to `res.json()` against the schema for the operation and status code. That’s why the create route declares `201` even though it returns the same shape as the lookup route.

Request validation is on by default. **JSON response validation is opt-in.** If you leave out `validateResponses: true`, the lookup will send the note.

## Run the three routes

Start the server with `node app.cjs`. In a second terminal, try these requests in order.

```sh
api=http://localhost:3000/v1

curl -i "$api/pets?limit=0"
curl -i "$api/pets?limit=1"

curl -i "$api/pets" -H 'Content-Type: application/json' \
  -d '{"id":42,"name":"Pepper"}'

curl -i "$api/pets" -H 'Content-Type: application/json' \
  -d '{"name":"Pepper"}'

curl -i "$api/pets/2"
curl -i "$api/pets/1"
```

| Request | Status | What happened |
| --- | --- | --- |
| List with a limit of 0 | 400 | The minimum is 1. |
| List with a limit of 1 | 200 | The list returns only Milo’s ID and name. |
| Create Pepper with ID 42 | 400 | The client can’t assign an ID. |
| Create Pepper with just a name | 201 | The server assigns ID 2. |
| Look up Pepper | 200 | The new record has only public fields. |
| Look up Milo | 500 | The response contains an extra property. |

The last two calls are the interesting ones. If my integration test creates a pet and immediately fetches it, **the test passes with the bug in place**. I need at least one fixture that looks like a real stored record, including the fields I never want to return.

For Milo, the server logs `/response must NOT have additional properties`. The caller gets `{"message":"Internal server error"}`. Compare that with the rejected POST, where the error points straight to `/body/id`. A client can fix a bad limit. Only we can fix this response.

## Fix the lookup and keep the test

Replace `res.json(pet)` in the lookup with the same projection the list uses.

```js
res.json(publicPet(pet))
```

Restart the server. The in-memory data resets, so Milo is still there and Pepper is gone. Save this regression test as `pets.test.mjs` and run `node --test pets.test.mjs` with the server running.

```js
import test from 'node:test'
import assert from 'node:assert/strict'

test('a pet with an intake note returns only public fields', async () => {
  const response = await fetch('http://localhost:3000/v1/pets/1')
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { id: 1, name: 'Milo' })
})
```

Why assert the exact response when the validator already checks it? Someone could add `intakeNote` to the OpenAPI document tomorrow. The validator would faithfully enforce the new contract. This test would still catch the disclosure.

## What else has changed since 2019?

Here’s where I’d take this API next.

- **Restrict who can create a pet.** Declare a security scheme and apply it to the POST operation. Register a handler under `validateSecurity.handlers` using the scheme’s name. Your handler verifies credentials and checks permissions. Declaring a bearer scheme alone won’t verify a token’s signature.
- **Handle richer data.** If the shelter adds an intake timestamp, a custom format can check its syntax. A `serDes` entry can turn a wire value into a JavaScript value and serialize it on the way out. I wrote about [what happens to conversions when a schema branch fails](/tech/openapi-branch-conversions/).
- **Model different kinds of pets.** Use `oneOf` when exactly one schema must match, `anyOf` when one or more can match, and `allOf` when every constraint applies. [The 5.9.0 changes](https://github.com/cdimascio/express-openapi-validator/pull/1305) address how required fields marked `readOnly` or `writeOnly` behave inside composed schemas.
- **Grow beyond one file.** Split schemas into files with `$ref`. If you’d like the spec to drive routing too, `operationHandlers` can map operations to handler functions. You can also keep the ordinary Express routes above.

The [project documentation](https://cdimascio.github.io/express-openapi-validator/) covers those options, multipart uploads and more.

If you already have request validation in place, try enabling response validation in your integration tests. Start with a route that returns a database record. Give that record one more field than the client should see.
