---
title: "JavaScript minification. It's easy!"
date: "2015-03-04"
slug: "javascript-minification-its-easy"
description: "Reduce the size of JavaScript files with a minifier."
tags: ["JavaScript"]
---

Minification is definitely not rocket science.

You just need a few simple tools...

- [cat](https://www.gnu.org/software/coreutils/manual/html_node/cat-invocation.html) or [type](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/type) - to concatenate files. (type for Windows users)
- [minifier](https://www.npmjs.com/package/minifier) - a js minifier (there are many, if you don't fancy minifier)

Setting up the tools is easy...

- `cat` and `type` come with their respective shells or systems.
- `minifier` - Simply Run:  `npm install -g minifier`

*>>Don't have npm!?!? It ships with Node.js. Get it [here](http://nodejs.org/download/)!<<*

And using the tools is also easy...

Minify a single JS file:

`minify --output myfile.min.js myfile.js`

Minify multiple JS files into one?

`cat file.js file2.js dir/file3.js dir/file4.js > myapp.js`
`minify --output myapp.min.js mayapp.js`

Running Windows? Remember to replace `cat` with `type`.

Thanks!
