---
title: "Java Getters and Setters with Lombok"
date: "2013-10-07"
slug: "java-getters-and-setters-with-lombok"
description: "Use Lombok annotations to generate Java accessors."
tags: ["boilerplate code", "getters", "Java", "Lombok", "Mutator method", "setters"]
---

Sick of all the boilerplate code required to create simple getter/setters with Java?
Checkout project [Lombok](http://projectlombok.org/features/GetterSetter.html)!

Let's suppose we want to create a simple class with the following:

- public getter/setter for age
- protected setter for name

With Vanilla Java, we might do the following:

```java
public class Person {
   private int age = 10;
   private String name;

   public int getAge() {
     return age;
   }
   public void setAge(int age) {
     this.age = age;<
   }
   protected void setName(String name) {
     this.name = name;
   }
```

However, with Lombok (we remove most of the cruft) and we simply write:

```java
 public class Person {
   @Getter @Setter private int age = 10;
   @Setter(AccessLevel.PROTECTED) private String name;
 }
```

How cool?!?!

Thank you!
