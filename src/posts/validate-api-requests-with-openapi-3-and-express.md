---
title: "APIs with Node.js and Express: Automatically validate API requests using an OpenAPI 3 specification"
date: "2019-03-26"
slug: "validate-api-requests-with-openapi-3-and-express"
description: "Use a Petstore API to validate query parameters and JSON bodies with the original express-openapi-validator middleware."
tags: ["OpenAPI","Express.js","Node.js"]
---

What should happen when a client asks for `GET /v1/pets?limit=-1`?

I can put a check in my Express handler. I also need to tell the developer calling the API that `limit` must be positive. If I’ve already written that rule in my OpenAPI document, why write it again in JavaScript?

That’s the idea behind [express-openapi-validator](https://github.com/cdimascio/express-openapi-validator). Let’s try it with three routes and two kinds of input.

## Describe the requests

Our pet store lets you list pets, add one, and look one up by ID. For the list, we’ll require a positive integer called `limit`. To add a pet, the client must send a JSON object with a `name`.

Save this as `openapi.yaml`.

```yaml
openapi: 3.0.0
info:
  title: Pet Store
  version: 1.0.0
servers:
  - url: http://localhost:3000/v1
paths:
  /pets:
    get:
      operationId: listPets
      parameters:
        - name: limit
          in: query
          required: true
          schema:
            type: integer
            minimum: 1
      responses:
        '200': { description: List of pets }
    post:
      operationId: addPet
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/NewPet'
      responses:
        '201': { description: Created pet }
  /pets/{id}:
    get:
      operationId: getPet
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: integer }
      responses:
        '200': { description: One pet }
        '404': { description: Pet not found }
components:
  schemas:
    NewPet:
      type: object
      required: [name]
      properties:
        name: { type: string }
```

There are two places where we use `required` for the POST. The first tells the client to send a body. The second tells the client what must be in it. Without that second rule, an empty object would satisfy the schema.

## Install the validator before the routes

This example uses the [March 2019 interface](https://github.com/cdimascio/express-openapi-validator/blob/dfe8973b33cfd0dd43b79a56ff8ec2f3325e16f3/example/app.js) from version 0.3.36 with Express 4. Save `app.js` alongside the spec.

```js
const express = require('express');
const { OpenApiValidator } = require('express-openapi-validator');
const app = express();
const pets = [{ id: 1, name: 'Max' }, { id: 2, name: 'Mini' }];

app.use(express.json());
new OpenApiValidator({ apiSpecPath: './openapi.yaml' }).install(app);

app.get('/v1/pets', (req, res) => {
  res.json(pets.slice(0, Number(req.query.limit)));
});

app.post('/v1/pets', (req, res) => {
  const pet = { id: pets.length + 1, name: req.body.name };
  pets.push(pet);
  res.status(201).json(pet);
});

app.get('/v1/pets/:id', (req, res) => {
  const pet = pets.find(p => p.id === Number(req.params.id));
  if (!pet) return res.sendStatus(404);
  res.json(pet);
});

app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ errors: err.errors });
});

app.listen(3000);
```

The order matters. Express parses the JSON first. The validator checks the parsed request and forwards failures to the error handler. By the time the POST handler runs, it can read `req.body.name`.

## Try both sides of the boundary

With the dependencies installed, run `node app.js` from the directory containing both files. In another terminal, try a negative limit and then the smallest valid one.

```sh
curl -i 'http://localhost:3000/v1/pets?limit=-1'
curl -i 'http://localhost:3000/v1/pets?limit=1'
```

Expect a `400` on the first request and a list containing Max on the second. Now send two valid JSON objects. Only one satisfies `NewPet`.

```sh
curl -i http://localhost:3000/v1/pets -H 'Content-Type: application/json' -d '{}'
curl -i http://localhost:3000/v1/pets -H 'Content-Type: application/json' -d '{"name":"Sparky"}'
```

The first request should fail with a `400`. The second should create Sparky with ID 3. Try `GET /v1/pets/3` to check.

That last lookup illustrates where the handler still has work to do. The spec can tell us that `3` is an integer. Only the application knows whether a pet with that ID exists.

*Adapted from [my original Medium article](https://levelup.gitconnected.com/build-an-api-with-node-js-4573d3520cf).*
