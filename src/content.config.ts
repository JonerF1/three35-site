/**
 * Content collections.
 *
 * work: one Markdown file per project in src/content/work/ (see _HOW-TO-ADD-WORK.md there).
 * Files starting with an underscore are ignored.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const work = defineCollection({
  loader: glob({ pattern: '**/[!_]*.md', base: './src/content/work' }),
  schema: ({ image }) =>
    z.object({
      /** Project name, e.g. "A new site for Harbour Coffee". */
      title: z.string(),
      /** The client's business name. */
      client: z.string(),
      /** One or two sentences for the cards and the top of the project page. */
      summary: z.string(),
      /** Which of our services the project used. */
      services: z.array(z.enum(['Web design', 'Marketing', 'Consulting'])).min(1),
      /** When it launched (YYYY-MM). Newest projects are shown first. */
      date: z.coerce.date(),
      /** Cover image (a screenshot works well), ideally 1600 × 1000 or larger, 16:10. */
      cover: image(),
      /** What the cover image shows, for screen readers. */
      coverAlt: z.string(),
      /** Link to the live site, if there is one. */
      url: z.string().url().optional(),
      /** Drafts show only on your computer, never on the live site. */
      draft: z.boolean().default(false),
    }),
});

export const collections = { work };
