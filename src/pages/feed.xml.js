import rss from "@astrojs/rss";
import { getCollection } from "astro:content";
import config from "../../site.config.json";

export async function GET(context) {
  const posts = (await getCollection("posts")).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime()
  );
  return rss({
    title: config.title,
    description: config.description,
    site: context.site,
    items: posts.map((post) => ({
      title: post.data.title,
      link: `/writing/${post.id}/`,
      pubDate: post.data.date,
      description: post.data.description,
      categories: post.data.tags,
    })),
  });
}
