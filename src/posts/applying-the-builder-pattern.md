---
ads: true
title: "The Java Builder pattern for expression trees and text"
date: "2014-02-18"
slug: "applying-the-builder-pattern"
description: "Build an expression tree and a printable formula from the same Java code. A subtraction test catches a bug that addition hides."
tags: ["Java", "Builder pattern", "Design patterns"]
originalFeaturedImage: "https://carminedimascio.com/wp-content/uploads/2014/02/lego3.jpg"
featuredImage: "/tech/images/archive/builder.png"
featuredImageAlt: "Modular building sections above an assembled house"
updated: "2026-12-27"
---

The first version of this tree builder used a stack to keep track of child nodes. To see how easy it is to reverse two children, try evaluating `10 - (3 + 2)` with a stack.

You push `10`, then the result of `3 + 2`. The first value you pop is `5`. Treat it as the left operand and you get `-5`. A test that only adds numbers would miss that bug.

Let's make the order explicit. We'll use the same steps to build a tree we can evaluate and a formula we can print.

## Describe the expression once

The shape of the expression fits in one method.

```java
static <T> T expression(Builder<T> b) {
    return b.subtract(b.number(10), b.add(b.number(3), b.number(2)));
}
```

Read it from the outside in. The root is a subtraction. Its left child is a number. Its right child is an addition.

In the terminology of *Design Patterns* by Gamma, Helm, Johnson and Vlissides, `expression` plays the **director**. It knows the steps. Each **builder** decides what each step produces.

This is a stateless variation on Builder. Each method returns a finished piece. The caller passes those pieces directly to the next method as left and right arguments. There's no shared stack or final `build()` call.

## Run both builders

Save this complete example as `Expressions.java`. It uses records and a sealed interface, so use JDK 17 or later.

```java
public class Expressions {
    interface Builder<T> {
        T number(int value);
        T add(T left, T right);
        T subtract(T left, T right);
    }

    static <T> T expression(Builder<T> b) {
        return b.subtract(b.number(10), b.add(b.number(3), b.number(2)));
    }

    sealed interface Expr permits Num, Add, Sub {
        int value();
    }

    record Num(int value) implements Expr {}

    record Add(Expr left, Expr right) implements Expr {
        public int value() {
            return left.value() + right.value();
        }
    }

    record Sub(Expr left, Expr right) implements Expr {
        public int value() {
            return left.value() - right.value();
        }
    }

    static class TreeBuilder implements Builder<Expr> {
        public Expr number(int n) { return new Num(n); }
        public Expr add(Expr l, Expr r) { return new Add(l, r); }
        public Expr subtract(Expr l, Expr r) { return new Sub(l, r); }
    }

    static class TextBuilder implements Builder<String> {
        public String number(int n) { return Integer.toString(n); }
        public String add(String l, String r) { return "(" + l + " + " + r + ")"; }
        public String subtract(String l, String r) { return "(" + l + " - " + r + ")"; }
    }

    public static void main(String[] args) {
        Expr tree = expression(new TreeBuilder());
        String text = expression(new TextBuilder());

        Expr expected = new Sub(new Num(10), new Add(new Num(3), new Num(2)));
        if (!tree.equals(expected)) throw new AssertionError(tree);
        if (tree.value() != 5) throw new AssertionError(tree);
        if (!text.equals("(10 - (3 + 2))")) throw new AssertionError(text);
        System.out.println(text + " = " + tree.value());
    }
}
```

```sh
java Expressions.java
```

You should see `(10 - (3 + 2)) = 5`. The three checks run even when Java assertions are disabled.

## What the type parameter buys us

With `TreeBuilder`, `T` is an `Expr`. With `TextBuilder`, it's a `String`. The same method calls produce different results.

| Step | TreeBuilder | TextBuilder |
| --- | --- | --- |
| Read 10 | `Num(10)` | `"10"` |
| Add 3 and 2 | `Add(Num(3), Num(2))` | `"(3 + 2)"` |
| Subtract | A `Sub` node with two children | `"(10 - (3 + 2))"` |

The tree column uses shorthand for the nodes. Java generates the `value()` accessor for the `Num` record. The two other records implement `value()` by evaluating their children.

The text builder never allocates an `Expr`. It puts parentheses around every operation, so it doesn't need to know which operators take precedence.

The signature `T subtract(T left, T right)` also rules out a mistake my old variable-length argument list allowed. Try calling it with one child. The compiler catches it before the builder runs.

## Make the bug visible

Change `new Sub(l, r)` to `new Sub(r, l)` in `TreeBuilder` and run the file again. The first check fails. Java records compare their components. The expected left child is a `Num`, but the actual left child is now an `Add`.

Restore that line. Now change the return statement in `expression` to build `(10 - 3) - 2`.

```java
return b.subtract(b.subtract(b.number(10), b.number(3)), b.number(2));
```

Both formulas evaluate to `5`. The structural check still catches the change. Comment out just that check and run again. The numeric check passes, then the text check fails because the director also gave the text builder a different formula.

That's the reason for three checks. The tree check verifies structure, the numeric check verifies evaluation and the string check verifies formatting.

## When I'd skip the builder

If all I needed was the tree, I'd write `new Sub(new Num(10), new Add(new Num(3), new Num(2)))` and stop there. The extra interface pays for itself when the same construction steps need different results.

The tradeoff is how often the operations change. Adding multiplication means editing the interface and every builder. Adding a new representation leaves the existing code alone.

Try implementing a `Builder<Integer>` that counts nodes. Return `1` for a number and `1 + left + right` for either operation. The original expression should give you five nodes.
