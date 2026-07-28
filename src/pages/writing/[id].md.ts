import { getCollection } from "astro:content";
import type { APIRoute } from "astro";

export async function getStaticPaths() {
  const posts = await getCollection("posts");
  return posts.map((post) => ({ params: { id: post.id }, props: { post } }));
}

export const GET: APIRoute = ({ props }) => {
  const { post } = props;
  // strip MDX import statements; they're build plumbing, not content
  const source = post.body
    .replace(/^import\s.+$\n?/gm, "")
    .trim();
  const body = `# ${post.data.title}\n\n${source}\n`;
  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};
