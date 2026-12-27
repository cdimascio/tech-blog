---
title: "Node.js / Express app generator: with ES.next, API validation, documentation, logging, and more"
date: "2017-04-11"
slug: "node-js-express-app-generator-with-es-next-api-validation-documentation-logging-and-more"
description: "Generate an Express project with API validation, logging, and Swagger documentation."
tags: ["Express.js", "JavaScript", "Logging", "Node.js", "REST", "structured_logging", "Swagger"]
originalFeaturedImage: "https://carminedimascio.com/wp-content/uploads/2017/04/swagger-node.jpeg"
---

[Take me to the [app generator](https://github.com/cdimascio/generator-express-no-stress)]

I'm at work on a new project. My team and I are building a highly scalable service platform and have elected to build it using the [microservices architecture pattern](http://microservices.io/patterns/microservices.html). The platform consists of many microservices, each of which is typically owned by a collaborating team. Teams are empowered to make decisions and choose technologies that best fit the need. This means that services may br written in a variety of different languages and/or stacks. In this case, its primarily Java ([Play Framework](https://www.playframework.com/)), Scala ([Play Framework](https://www.playframework.com/)), and JavaScript ([ExpressJs](http://expressjs.com) [node.js](http://www.nodejs.org/)). We are also using Cloudant, Redis, and Postgres for persistent storage.

I am currently focused on a few node.js services. When starting out, I quickly found myself scaffolding the same basic node.js app for each new service.

> "Makes sense, right? I'm working on a bunch of node.js services. I should keep them consistent".

Each new service requires *structured logging*, *environment based configuration*, *API validation*, *API documentation*, a *transpilation pipeline* and so forth. I repeat myself each time I create a new service. Repetition doesn't sit well with me...

> As a result, I decided to create a [Yeoman](http://yeoman.io/) generator, called [express-no-stress](https://github.com/cdimascio/generator-express-no-stress) to do this work for me.

The generator scaffolds a consistent, fully functional REST API. It takes just seconds to generate. I get to focus my time on new code.

The generator includes the following:
- [Express.js](http://expressjs.com) - a fast, unopinionated , minimalist web framework for node.js.
- [Babel.js](http://babeljs.io) - a compiler that enables you to use next generation Javascript today.
- [Bunyan](https://github.com/trentm/node-bunyan) - a simple and fast JSON logging module for node.js services.
- [dotenv](https://www.npmjs.com/package/dotenv) - Loads environment variables from .env for node.js projects.
- [Backpack](https://github.com/palmerhq/backpack) - a minimalistic build system for node.js.
- [Swagger](http://swagger.io/) - a simple yet powerful representation of your RESTful API.
- [SwaggerUI](http://swagger.io/) - dynamically generated, beautiful documentation and sandbox from a Swagger-compliant API.
- Cloud Ready - deploy to any cloud. A [CloudFoundry](https://www.cloudfoundry.org) and [Bluemix](https://www.bluexmix.net) example provided. See [README](https://github.com/cdimascio/generator-express-no-stress)

If you're building microservices or even if your not. Give the [express-no-stress generator](https://github.com/cdimascio/generator-express-no-stress) a try.

You can get started [here](https://github.com/cdimascio/generator-express-no-stress).

It just might help :-D
