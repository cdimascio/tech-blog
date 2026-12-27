---
title: "Extract the main text and metadata from HTML with Essence"
date: "2018-12-04"
slug: "extract-main-text-from-html-with-essence"
description: "Use Essence in Kotlin and Java to separate article text from navigation and pull metadata into a search index."
tags: ["Kotlin","Java","Search"]
---

Suppose you search a collection of articles for “careers” and get a hit on every page. The articles cover everything from baseball to databases. What do they have in common? A link to the company’s careers page in the footer.

I ran into this class of problem while working on a search project. Our collections included PDFs, Word documents and HTML. Some arrived as files, others as URLs. Once we had the documents, we needed to decide which words belonged in the index.

Stripping the HTML tags still leaves the navigation, related stories, newsletter prompts and footer. On a short article those can easily account for most of the words on the page.

## Find the article inside the page

I started [Essence](https://github.com/cdimascio/essence) to pick out the main body of a page and collect useful information about it. The library takes an HTML string. That lets you use the same extraction code for an uploaded file and a page you’ve downloaded.

Here’s the Kotlin version, assuming `html` contains the source of the page.

```kotlin
import io.github.cdimascio.essence.Essence

fun inspectPage(html: String) {
    val page = Essence.extract(html)
    println(page.title)
    println(page.text)
}
```

And here’s how to get the same fields in Java.

```java
import io.github.cdimascio.essence.Essence;

class PageInspector {
    static void inspectPage(String html) {
        var page = Essence.extract(html);
        System.out.println(page.getTitle());
        System.out.println(page.getText());
    }
}
```

The Java example uses local variable type inference, available in Java 10.

## Decide what goes into the index

I’d put `text` in the searchable body and give `title` its own field. That way a match in the headline can carry more weight than a mention halfway through the story. When available, the author and publication date make useful filters. The description can supply a short preview in the results.

A quick way to evaluate the extraction is to take two unrelated articles from the same site. Pick a sentence unique to one story and a phrase from the shared footer. Search for both. You want the sentence to find one document and the footer phrase to find neither.

I also built a small web demo that fetched a URL and displayed the extracted fields. Seeing the text next to the original page makes it much easier to spot where an article ends and the list of recommended stories begins.

*Adapted from [my original Medium article](https://medium.com/@cdimascio/extract-the-main-content-text-and-more-from-an-html-document-1d3dcb3d3ba6).*
