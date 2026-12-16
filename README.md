# Engineering notes

A Markdown blog by Carmine DiMascio, published at https://ravello.rocks/tech-blog/.

## Local development

Use Node.js 22 or later.

```sh
npm ci
npm run dev
```

Open http://localhost:4173/tech-blog/. The development server rebuilds when Markdown or public assets change. Run `npm run build` to generate the static site in `dist/`.

## Write a post

Create a file in `src/posts/` with Markdown and YAML front matter. The filename can match the slug.

```markdown
---
title: "My article"
date: "2026-12-16"
description: "A short summary for the article list and search results."
slug: "my-article"
tags: ["Engineering"]
---

Write the article here. Fenced code blocks support language highlighting.
```

Use a unique lowercase slug. Put images in `public/images/` and reference them as `/tech-blog/images/name.jpg`. Posts are listed newest first. The build generates article pages, a sitemap, and an RSS feed.

## Deployment

Pushes to `main` build and publish the site to the `tech-blog/` prefix of the Ravello S3 bucket. The workflow uses GitHub OIDC and invalidates the blog paths in the shared CloudFront distribution. Repository variables are `AWS_ROLE_ARN`, `AWS_REGION`, `SITE_BUCKET_NAME`, and `CLOUDFRONT_DISTRIBUTION_ID`. The Ravello CDK stack manages the role and routing.

## Infrastructure ownership

The shared CloudFront distribution, S3 bucket, and the `TechBlogGitHubDeployRole` are managed by the `RavelloSiteStack` in [cdimascio/ravello](https://github.com/cdimascio/ravello/tree/main/infra). The role can write only to `tech-blog/` and invalidate the shared distribution. The blog workflow publishes content on merges to `main`.

The initial articles were migrated from Carmine's previous engineering site. Their images are stored locally so the published blog remains independent of the old domain.

## Newsletter

The portfolio’s primary signup joins the existing Ravello music mailing list through the shared AWS API. The form clearly describes the music updates and uses the subscribe button as the opt-in action. Subscribers are managed at https://ravello.rocks/cmd. No separate technical mailing list is created.
