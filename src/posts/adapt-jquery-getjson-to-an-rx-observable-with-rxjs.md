---
title: "Adapt jQuery.getJSON to an Rx.Observable with RxJs"
date: "2016-01-06"
slug: "adapt-jquery-getjson-to-an-rx-observable-with-rxjs"
description: "Wrap a jQuery JSON request in an RxJS Observable."
tags: ["JavaScript", "observable", "reactivex", "rxjs"]
originalFeaturedImage: "https://carminedimascio.com/wp-content/uploads/2016/01/reactivex.png"
---

[Rx](http://reactivex.io/) provides an incredible and fluent API to help untangle your asynchronous JavaScript code.
Here we'll see how to adapt [jQuery's](https://jquery.com/) [getJSON](http://api.jquery.com/jquery.getjson/) method to an Rx `Observable` with only a small bit of code.

```javascript
function getJSON(url, data) {
  return Rx.Observable.create(observer => {
    var canceled = false;
    if (!canceled) {
      jQuery.getJSON(url, data).
        done(data => {
          observer.onNext(data);
          observer.onCompleted();
        }).
        fail(err => observer.onError(err));
    }
    return () => canceled = true;
  });
}
```

Now that `$.getJSON` has been adapted to an `Observable`, we can full take advantage of all the goodness that Rx provides. For example, let's ask Rx to automatically retry the request if it fails!

```javascript
getJSON('https://api.ipify.org', { format: 'json' }).
  retry(3). // retry 3 times, prior to throwing
  forEach(e => console.log(e));
```

I've also posted these snippets as a [Gist](https://gist.github.com/cdimascio/9ea78af75d92b3d599d3).
