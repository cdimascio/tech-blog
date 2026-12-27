---
title: "Create a baseball-themed app powered by Weather Company Data for IBM Bluemix and DBpedia"
date: "2017-01-31"
slug: "create-a-baseball-themed-app-powered-by-weather-company-data-for-ibm-bluemix-and-dbpedia"
description: "Combine ballpark data from DBpedia with local weather in a React application."
tags: ["bluemix", "dbpedia", "IBM", "JavaScript", "Node.js"]
originalFeaturedImage: "https://carminedimascio.com/wp-content/uploads/2017/01/twitterdw-30048-baseballapp.png"
featuredImage: "/tech/images/archive/ballpark.png"
featuredImageAlt: "A baseball stadium under rain clouds and weather contours"
---

I wrote a developerWorks article about combining Major League Baseball park data from DBpedia with local weather from IBM Bluemix. The [ballparks source code](https://github.com/cdimascio/ballparks) preserves the original React and Node.js project.

## Two kinds of data, two refresh schedules

The useful design question is how to connect a place to an observation. A stadium name works for the fan choosing a ballpark. A weather lookup needs a location. A SPARQL query can supply the coordinates for a park, which in turn give the application a way to request local conditions.

If you rebuild this example, keep the park record separate from the weather reading. A park can change names without moving, while a temperature can change before the end of an inning. Cache the park coordinates by a stable identifier and timestamp the weather independently.

Try loading a park with the weather lookup disabled. A fan should still see the stadium information. A missing temperature should have its own state, since zero is a perfectly valid reading.
