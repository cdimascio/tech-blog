---
title: "Create a natural language question answering system with IBM Watson on Bluemix"
date: "2014-06-02"
slug: "create-a-natural-language-question-answering-system-with-ibm-watson-on-bluemix"
description: "Build a question answering application with the Watson service on Bluemix."
tags: ["IBM", "JavaScript", "Node.js", "REST", "watson"]
originalFeaturedImage: "https://carminedimascio.com/wp-content/uploads/2014/06/dw2.jpg"
---

Swami Chandrasekaran and I wrote a developerWorks article on building a question answering application with IBM Watson on Bluemix. The original article used the Watson services available in 2014.

## From a question to a candidate answer

Consider a question about a film. “Who directed the movie that won Best Picture in 1976?” looks like a request for a person, but the system needs to identify a movie first. There’s also a timing ambiguity. Does 1976 refer to the ceremony or to the year of release?

A useful way to break down the problem is to separate three tasks.

- **Interpret the question.** Identify the expected answer type and flag the ambiguous date.
- **Generate candidates.** Find the films for each interpretation, then look up each director.
- **Evaluate the evidence.** Keep the award record and the directing credit with each candidate. If both interpretations remain plausible, ask which year the user meant.

That last step changes the experience of using a question answering system. The user gets a chance to correct the premise before a confident answer sends them in the wrong direction.
