---
ads: true
title: "Scala Futures by example: when can two calls overlap?"
date: "2015-01-02"
updated: "2026-12-27"
slug: "working-with-scala-futures"
description: "Use a Promise to test when a second call starts, then decide whether it should run if the first one fails."
tags: ["asynchronous", "Scala"]
originalFeaturedImage: "https://carminedimascio.com/wp-content/uploads/2014/03/scala-logo.png"
---

A page needs a customer's profile and recent orders. Both services take the same customer ID. Suppose each method starts a request when you call it and returns a `Future`. Can the two requests run at the same time?

```scala
for {
  profile <- loadProfile(id)
  orders  <- loadOrders(id)
} yield (profile, orders)
```

This code calls the orders service only after the profile succeeds. If the profile takes 200 ms and orders take 300 ms, the page takes roughly 500 ms to assemble. We had the customer ID from the start. Why did we wait?

## Find the hidden dependency

For these simple bindings, the compiler translates the expression into the equivalent of this code.

```scala
loadProfile(id).flatMap { profile =>
  loadOrders(id).map { orders =>
    (profile, orders)
  }
}
```

Look at where `loadOrders(id)` sits. It's inside the function passed to `flatMap`. That function runs only when the profile succeeds. If the profile fails, we never ask for orders.

Use `map` to turn a successful value into another value. Use `flatMap` when the next step itself returns a future. Here `flatMap` gives the caller one future containing the pair instead of a future containing another future.

## Let independent calls overlap

```scala
val profile = loadProfile(id)
val orders  = loadOrders(id)
val page    = profile.zip(orders)
```

Now both calls can make progress at once. The method calls start the requests. `zip` combines their results. You could keep the original `for` expression and replace the two method calls with the values `profile` and `orders` to get the same successful pair.

With enough capacity, the estimate drops to about 300 ms. That's the slower of the two calls. A shared connection or a busy thread pool can still limit concurrency.

The distinction matters when reading unfamiliar code. A `Future[A]` represents an eventual value of type `A` or a failure. Writing `Future { work() }` submits work to an `ExecutionContext` when you create the future. A method returning a future might instead hand you a cached result. Check which behavior you have before you move a call.

## Prove the order without a stopwatch

A `Promise` lets us hold the profile request open. We'll count calls to the orders method before and after we complete the profile. The test checks call order directly. The only time limit is a five-second timeout to keep the test from hanging.

Save this standalone example as `Orders.scala`. With Scala 2.13 installed, run `scalac Orders.scala` and then `scala Orders`.

```scala
import java.util.concurrent.atomic.AtomicInteger
import scala.concurrent.{Await, Future, Promise}
import scala.concurrent.ExecutionContext.Implicits.global
import scala.concurrent.duration._

object Orders {
  def check(overlap: Boolean, fail: Boolean): Unit = {
    val profile = Promise[String]()
    val calls = new AtomicInteger(0)

    def loadOrders(): Future[List[Int]] = {
      calls.incrementAndGet()
      Future.successful(List(42))
    }

    val page = if (overlap) {
      profile.future.zip(loadOrders())
    } else {
      for {
        name   <- profile.future
        orders <- loadOrders()
      } yield (name, orders)
    }

    val before = calls.get()
    require(before == (if (overlap) 1 else 0))

    val error = new RuntimeException("profile unavailable")
    if (fail) profile.failure(error)
    else profile.success("Ada")

    val result = Await.ready(page, 5.seconds).value.get
    if (fail) require(result.failed.get eq error)
    else require(result.get == ("Ada", List(42)))

    val after = calls.get()
    require(after == (if (fail && !overlap) 0 else 1))
    println(s"overlap=$overlap fail=$fail calls=$before->$after")
  }

  def main(args: Array[String]): Unit = {
    for {
      overlap <- List(false, true)
      fail    <- List(false, true)
    } check(overlap, fail)
  }
}
```

Scala evaluates the argument to `zip` immediately, so `loadOrders()` runs while the promise is still open. In the sequential version the first count stays at zero. The test waits for the combined result before taking the second count.

| Calls | Profile result | Before completion | After completion |
| --- | --- | ---: | ---: |
| Sequential | Success | 0 | 1 |
| Sequential | Failure | 0 | 0 |
| Overlapping | Success | 1 | 1 |
| Overlapping | Failure | 1 | 1 |

The last row is the cost of saving time on the happy path. We issued an orders request for a page we couldn't assemble. A failed combined future doesn't cancel work we started. If the first call determines whether the user can access the orders, keep the dependency.

I used `Await.ready` so the command-line test could inspect both successful and failed results before exiting. In a request handler I'd return the future and let the framework handle completion.

## Distinguish an empty result from a timeout

Suppose the page can show a profile even when the orders service times out. Returning an empty list on every error would tell the customer they had no orders. Instead, give the caller a way to show “Orders unavailable.”

Back in the service example, assume an implicit `ExecutionContext` is in scope and `loadOrders(id)` returns a `Future[List[Int]]`. If the client reports timeouts with `java.util.concurrent.TimeoutException`, change the orders call like this.

```scala
import java.util.concurrent.TimeoutException

val recent: Future[Option[List[Int]]] =
  loadOrders(id).map[Option[List[Int]]](Some(_)).recover {
    case _: TimeoutException => None
  }
```

Combine the profile with `recent` using `profile.zip(recent)`. Now `Some(Nil)` means the lookup succeeded and returned no orders. `None` means it timed out. Other failures still reach the caller. Configure the deadline in the client. The `recover` call only handles a failure the client reports.

## Run two callbacks in sequence

Two separate `onComplete` callbacks on the same future can run in either order. For ordered side effects, chain `andThen` and use the future it returns.

```scala
import scala.util.{Failure, Success}

val observed = page.andThen {
  case Success(_) => println("page ready")
  case Failure(e) => println(s"page failed: $e")
}.andThen {
  case _ => println("page attempt finished")
}
```

The second callback receives the original result even if the first throws a nonfatal exception. The execution context reports that exception. If the first callback starts another asynchronous operation, `andThen` doesn't wait for that operation to finish. Use `flatMap` when the next step depends on its success.

For more on scheduling and blocking, see the [Scala guide to Futures and Promises](https://docs.scala-lang.org/overviews/core/futures.html) and the [Scala 2.13 Future API](https://www.scala-lang.org/api/2.13.16/scala/concurrent/Future.html).
