import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { baseSchema } from "@cottontail/astro-kit/content";

export const collections = {
  blog: defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
    schema: baseSchema.extend({
      publishedAt: z.coerce.date(),
      updatedAt: z.coerce.date().optional(),
    }),
  }),
};
