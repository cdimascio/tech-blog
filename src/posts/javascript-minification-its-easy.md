---
title: "JavaScript minification. It's easy!"
date: "2015-03-04"
slug: "javascript-minification-its-easy"
description: "Reduce the size of JavaScript files with a minifier."
tags: ["JavaScript"]
---

Minification is definitely not rocket science.

You just need a few simple tools...

- [cat](http://unixhelp.ed.ac.uk/CGI/man-cgi?cat) or [type](http://www.microsoft.com/resources/documentation/windows/xp/all/proddocs/en-us/ntcmds.mspx?mfr=true) - to concatenate files. (type for Windows users)
- [minifier](https://www.npmjs.com/package/minifier) - a js minifier (there are many, if you don't fancy minifier)

Setting up the tools is easy...

- `cat` / `type -`Nothing to do!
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
