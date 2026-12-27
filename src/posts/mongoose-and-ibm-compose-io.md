---
title: "Mongoose and IBM Compose.io"
date: "2018-01-03"
slug: "mongoose-and-ibm-compose-io"
description: "Connect Mongoose to an application database while authenticating against the admin database on IBM Compose."
tags: ["MongoDB","Mongoose","Node.js"]
---

Why would a connection to IBM Compose work with the `admin` database and fail with the same credentials when you switch to your application’s database?

Changing that one part of the URL can change two things. Mongoose selects a different database for your queries, and the driver tries to authenticate the user there, too. Compose created the user in `admin`.

## Select the database and the authentication source separately

Say your application stores its data in `orders`. Keep the hosts and ports from Compose, put `/orders` after the last host, and add `authSource=admin` to the query string.

```text
mongodb://USER:PASSWORD@HOST1:PORT1,HOST2:PORT2/orders?ssl=true&authSource=admin
```

The path tells Mongoose where to read and write. The `authSource` parameter tells MongoDB where to look up the user. That user still needs permission to work with `orders`.

## Supply the Compose certificate

I saved the certificate from Compose as `mongo.cert` and passed it along with the connection options. Here’s how that looked with the Mongoose driver options available in 2018.

```js
const fs = require('fs');
const mongoose = require('mongoose');

const options = {
  ssl: true,
  sslValidate: true,
  sslCA: [fs.readFileSync('mongo.cert')]
};

mongoose.connect(process.env.MONGODB_URI, options);
```

Set `MONGODB_URI` to the connection string with your own values. If the password contains a character like `@` or `/`, percent-encode that character in the password before assembling the URI.

You can find the [complete Mongoose and Compose example on GitHub](https://github.com/cdimascio/mongoose-compose-example).

*Adapted from [my original Medium article](https://medium.com/@cdimascio/mongoose-and-ibm-compose-io-b0ccc715f539).*
