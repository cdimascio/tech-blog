---
title: "UUIDs with MongoDB and Node.js"
date: "2018-09-10"
slug: "uuids-with-mongodb-and-node-js"
description: "Query a BSON UUID from a URL parameter and return a readable string to an API client."
tags: ["MongoDB","Node.js","JavaScript"]
---

Two of our services need to agree on the ID of a document. One sends it over HTTP, the other looks it up in MongoDB. The ID in the request looks exactly like the ID in the database, but `findOne` returns `null`. What happened?

The URL contains a string. In our collection, `_id` is a BSON binary value with UUID subtype 4. MongoDB takes the type into account when matching the two.

There’s a good reason to keep that distinction. A UUID occupies 16 bytes in binary form. The familiar string with four hyphens takes 36 characters. I like the compact representation in the database and the readable one in a URL or a log.

## Convert the ID before the query

We built [uuid-mongodb](https://github.com/cdimascio/uuid-mongodb) to handle the conversion. Here’s an example using the [1.0.2 API](https://github.com/cdimascio/uuid-mongodb/tree/2858ddf1a7101bcf7ecad19463a6590c01ba0117).

```js
const MUUID = require('uuid-mongodb');

async function findUser(users, id) {
  const key = MUUID.from(id);
  return users.findOne({ _id: key });
}
```

If the caller passes `393967e0-8de1-11e8-9eb6-529269fb1459`, the driver gets a binary value in the query. There’s no need to fetch a collection of users and compare their IDs in JavaScript.

## Convert it back for the client

The driver gives us a BSON value when we read the document. Wrapping that value with `MUUID.from` gives us a `toString` method that formats the UUID with its hyphens.

```js
async function getUserSummary(users, id) {
  const user = await findUser(users, id);
  if (!user) return null;

  return {
    id: MUUID.from(user._id).toString(),
    name: user.name
  };
}
```

One useful integration test is to insert a user with `_id: MUUID.v4()`, fetch the user by the string form of that ID, and pass the returned `id` straight back into the same lookup. That exercises both conversions.

If your collection already stores strings, keep querying it with strings until you migrate the data. Changing the query alone leaves you with the same mismatch in reverse.

*Adapted from [my original Medium article](https://medium.com/@cdimascio/uuids-with-mongodb-and-node-js-d4a8a188344b).*
