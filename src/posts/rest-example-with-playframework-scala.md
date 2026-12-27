---
title: "REST example with PlayFramework Scala"
date: "2014-11-22"
slug: "rest-example-with-playframework-scala"
description: "Implement REST endpoints with Scala and the Play Framework."
tags: ["REST", "Scala"]
originalFeaturedImage: "https://carminedimascio.com/wp-content/uploads/2014/03/play-logo.png"
---

[Scala](https://www.scala-lang.org/) is an incredible language!! It is ridiculously concise and is packed full of wonderful features that combine to provide a pure functional and pure oo language. Currently, I am working on two Scala Play2 projects and I couldn't be happier.

In this post, we will build a super simple REST service using Play and Scala. Once again, we'll go with the Cars theme!

## Prerequisites:

- This example used Typesafe Activator, a historical Play development tool.
- Launch `activator ui` and install the play-scala template. (This will provide the scaffolding for our Play app)

## Defining REST endpoints

Play provides a very straight forward mechanism for defining routes. To do so, simply define each route along with a mapping to its handler or `Controller` class. Here we define the routes for our Cars example:

Open `conf/routes` and add the following:

```scala
# Get a car by its id
GET         /api/cars/:id    controllers.CarController.get(id: Long)
# Get all cars
GET         /api/cars        controllers.CarController.get
# Create a new car
POST        /api/cars        controllers.CarController.create
```

Defining routes is not only straightforward, but it also doubles as documentation. The routes file provides a clear and concise definition of our REST endpoints.

## Defining endpoint behavior using `Controller`s

Currently, we have a REST API, however the API doesn't do anything. To define behavior for each of our endpoints, we must implement the functions that map to our routes. Typically, this behavior is defined in a controller object that extends the `play.api.mvc.Controller` trait. Extending the `Controller` trait is not required, however it provides many of useful helpers e.g. `Action`, `Action.async`, etc.

Create a new object `controllers.CarController` in the `app` directory.
Implement the following methods in `CarController`:

```scala
import play.api.mvc._
import play.api.libs.json.Json

object CarController extends Controller {

  def create = Action { implicit request =>
    val response = Json.obj("make" -> "Audi", "model" -> "A5")
    Ok(response)
  }

  def get = Action { implicit request =>
    val response = Json.arr(
             Json.obj("make" -> "Audi", "model" -> "A5"),
             Json.obj("make" -> "BMW", "model" -> "335"))
    Ok(response)
  }

  def get(id: Long) = Action { implicit request =>
    val response = Json.obj("make" -> "Audi", "model" -> "A5")
    Ok(response)
  }
}
```

## Check the response shape

With the example running locally on port 9000, compare the collection with a single car.

```sh
curl http://localhost:9000/api/cars
curl http://localhost:9000/api/cars/1
```

The collection returns an array with an Audi and a BMW. The second route always returns the Audi, even if you change the ID. The POST handler also returns a fixed object. Repeat the collection request after a POST and the count stays at two. To test persistence, see [Testing with Specs2 and Play ReactiveMongo](/tech/testing-with-specs2-and-play-reactivemongo/).
