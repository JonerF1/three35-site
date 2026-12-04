import { getCollection, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'work'>;

/** Published projects, newest first. Drafts are included only on the local preview (npm run dev). */
export async function getProjects(): Promise<Project[]> {
  const all = await getCollection('work', ({ data }) => import.meta.env.DEV || !data.draft);
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const projectYear = (p: Project) => p.data.date.getUTCFullYear();
