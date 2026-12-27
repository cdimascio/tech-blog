---
title: "Build APIs using Express.js and Swagger"
date: "2017-06-11"
slug: "build-apis-using-express-js-and-swagger"
description: "Scaffold a Node.js service with generator-express-no-stress and try a failing request against its Swagger definition."
tags: ["Node.js","Express.js","Swagger"]
---

When I sit down to write a new API, I’d like to start with the first endpoint. In practice I keep answering the same questions. How will another developer run the service? Where will they find the docs? What happens if they leave a required field out of a request?

I put those decisions into [generator-express-no-stress](https://github.com/cdimascio/generator-express-no-stress). Let’s generate an API and see what we get before we write a line of application code.

## Scaffold the service

Here’s the [June 2017 version](https://github.com/cdimascio/generator-express-no-stress/tree/2c2f0d20ff26ebbd5eb6bdb4fc81917a1e54e1e7) of the generator. Accept the defaults so the URLs below match your app.

```sh
npm install -g yo generator-express-no-stress@3.1.2
yo express-no-stress myapp
cd myapp
npm run dev
```

Open `http://localhost:3000/api-explorer/`. Expand the Examples section in Swagger UI. You can list examples, create one, or fetch one by ID. Try the list operation and you’ll see both the URL the client called and the response from Express.

## Leave out a required field

Open `server/common/swagger/Api.yaml`. The POST operation on `/examples` points to a definition that looks like this:

```yaml
ExampleBody:
  type: object
  required:
    - name
  properties:
    name:
      type: string
```

What happens if we send a perfectly good JSON object with the wrong field?

```sh
curl -i http://localhost:3000/api/v1/examples \
  -H 'Content-Type: application/json' \
  -d '{"woops":"examples requires a name property!"}'
```

![The generated service returns 400 Bad Request and identifies name as the missing property.](/tech/images/archive/express-no-stress-validation.png)

Now try `{"name":"first"}`. The request passes validation and reaches the controller. The same Swagger definition that told the developer what to send also caught the mistake.

## Make it your own

Start with the example router in `server/api/controllers/examples/router.js`. Follow it to the controller and then to `server/api/services/examples.service.js`. That’s the path to replace when you add your own data.

The generated app uses Babel and Backpack for the build, dotenv for local configuration and Pino for structured logs. The repository also includes a Cloud Foundry deployment example. Once the service runs, the part I’d keep open alongside the controller is the Swagger file. Every new operation you describe there gives the next developer something they can try.

*Adapted from [my original Medium article](https://medium.com/@cdimascio/build-apis-using-express-js-and-swagger-with-the-express-no-stress-generator-ec99dbbb0b37).*
