---
ads: true
title: "Why Java drops FINE messages and prints INFO twice"
date: "2013-08-04"
updated: "2026-12-27"
slug: "java-logging-using-the-java-logging-apis"
description: "Trace a message through java.util.logging and enable diagnostics for one package without flooding the console."
tags: ["Java", "Java Logging", "Logging"]
originalFeaturedImage: "https://carminedimascio.com/wp-content/uploads/2013/08/javalogging.jpg"
---

You set a logger to `FINE`, restart the application and get exactly the same output. So you add a console handler. Now the missing line appears, and every `INFO` message prints twice.

You can reproduce both symptoms with one Java class. The key is to follow a message through two separate decisions. Will the logger create a record? Will a handler publish it?

## Reproduce the missing message

Save this as `LogDemo.java`. Use JDK 17 or later with the standard logging defaults. Each run starts a fresh JVM so handler changes don't carry over.

```java
import java.util.logging.ConsoleHandler;
import java.util.logging.Level;
import java.util.logging.Logger;

public class LogDemo {
    private static final Logger log = Logger.getLogger("shop.checkout");

    public static void main(String[] args) {
        if (args.length > 0) {
            log.setLevel(Level.FINE);
        }
        if (args.length > 0 && args[0].equals("duplicate")) {
            ConsoleHandler extra = new ConsoleHandler();
            extra.setLevel(Level.FINE);
            log.addHandler(extra);
        }

        System.err.println("FINE enabled? " + log.isLoggable(Level.FINE));
        log.fine(() -> "Looking up shipping rates");
        log.info("Order accepted");
        Logger.getLogger("shop.catalog").fine("Loading inventory");
    }
}
```

```sh
javac LogDemo.java
java LogDemo
java LogDemo fine
java LogDemo duplicate
```

Ignore the timestamps. Count how often each message appears.

| Argument | FINE enabled? | Shipping lookup | Order accepted |
| --- | --- | --- | --- |
| None | false | 0 | 1 |
| `fine` | true | 0 | 1 |
| `duplicate` | true | 1 | 2 |

Look at the second row. `isLoggable` returns `true`. Where did the message go?

## Follow the record to the console

**First run.** The logger named `shop.checkout` has no explicit level. It inherits the nearest configured level in its hierarchy, here `INFO` from the root logger. The logger drops `FINE` before it even calls the lambda that supplies the message.

**Second run.** The checkout logger now accepts `FINE` and forwards the record to the root logger's console handler. That handler has its own `INFO` threshold. It drops the record.

**Third run.** The extra handler on `shop.checkout` accepts both messages. By default, the logger also forwards records to its parent's handlers. The root console handler accepts the order confirmation, so you see it twice.

One detail makes the fix possible. Once the child logger accepts a record, the parent logger's level isn't checked again on the way to its handlers. You can leave the root logger at `INFO` and let its handler print finer detail for checkout.

## Fix both problems with one configuration file

Save this as `logging.properties` in the directory containing `LogDemo.class`.

```properties
handlers=java.util.logging.ConsoleHandler
.level=INFO
shop.checkout.level=FINE
java.util.logging.ConsoleHandler.level=FINE
java.util.logging.ConsoleHandler.formatter=java.util.logging.SimpleFormatter
java.util.logging.SimpleFormatter.format=%4$s %3$s - %5$s%6$s%n
```

Run without an application argument so the demo skips its extra handler. In your own code, remove the redundant `addHandler` call. A configuration file can't prevent application code from installing another handler later.

```sh
java -Djava.util.logging.config.file=logging.properties LogDemo
```

Expected output on standard error:

```text
FINE enabled? true
FINE shop.checkout - Looking up shipping rates
INFO shop.checkout - Order accepted
```

Why is the inventory message missing? `shop.catalog` still inherits `INFO`. Change `shop.checkout.level` to `shop.level` and run the same command. Both loggers now inherit `FINE` from `shop`. You should see `FINE shop.catalog - Loading inventory` too.

The [SimpleFormatter format string](https://docs.oracle.com/en/java/javase/17/docs/api/java.logging/java/util/logging/SimpleFormatter.html) selects the level, logger name, message and exception. I keep `%6$s` even in examples without exceptions. Omit it and a call like `log.log(Level.WARNING, "Rate lookup failed", ex)` loses its stack trace in the formatted output.

## When you want a separate handler

Suppose checkout needs its own destination. If that destination should be the only one, add `log.setUseParentHandlers(false)` immediately after `log.addHandler(extra)`. Recompile and run `java LogDemo duplicate`. Each checkout message now appears once.

Be careful where you put that line. Turning off forwarding on a logger with no handler of its own can silence it completely. In a library I'd leave that choice to the application.

## Three checks for a real application

- **Redirecting stdout misses the logs.** The standard `ConsoleHandler` writes to standard error. In a POSIX shell, try `java LogDemo >run.log 2>&1` to capture both output streams.
- **One message is still missing.** Check filters on the originating logger and on each handler. Either can reject a record even when the levels match.
- **Each test adds another copy.** Look for setup code that calls `addHandler` repeatedly on the same logger. A test that installs its own handler should remove and close it during cleanup.

For more on configuring an application, see [setting Java logging defaults and overriding them with logging.properties](/tech/how-to-programmatically-set-java-logging-defaults-and-override-these-defaults-using-logging-properties/). The [JDK Logger documentation](https://docs.oracle.com/en/java/javase/17/docs/api/java.logging/java/util/logging/Logger.html) covers level inheritance and forwarding in detail.
