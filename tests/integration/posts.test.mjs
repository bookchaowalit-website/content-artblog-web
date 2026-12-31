// The post files, the MCP route, the pages, the ?tag= rewrites and the sitemap of one running build agree.
import assert from "node:assert/strict";
import { test } from "node:test";
import { articles, asHtml, listed, page, send, tool } from "../server/client.mjs";

const SITE = "https://artblog.bookchaowalit.com";
const slugs = (list) => list.map((item) => item.slug).sort();
const tags = [...new Set(articles.flatMap((article) => article.tags))];

test("MCP, the posts page and the sitemap list exactly the post files", async () => {
  const { posts } = await tool("get_art_posts", { limit: 50 });
  assert.deepEqual(slugs(posts), slugs(articles));
  assert.deepEqual(listed((await page("/posts/")).html), posts.map((post) => post.slug), "the page shows them in the same order");
  const sitemap = await (await send("/sitemap.xml")).text();
  assert.deepEqual(
    [...sitemap.matchAll(/<loc>([^<]*\/posts\/[^<]+\/)<\/loc>/g)].map((match) => match[1]).sort(),
    slugs(articles).map((slug) => `${SITE}/posts/${slug}/`),
  );
});

test("every post that MCP returns has a page with its title, and the body is the file's text", async () => {
  for (const { slug, title, body } of articles) {
    const answer = await tool("get_art_post", { slug });
    assert.equal(answer.post.title, title, slug);
    assert.equal(answer.post.content.trim(), body, slug);
    const shown = await page(`/posts/${slug}/`);
    assert.equal(shown.status, 200, slug);
    assert.ok(shown.html.includes(`>${asHtml(title)}</h1>`), `${slug}: the title is the page heading`);
    assert.ok(shown.html.includes(`rel="canonical" href="${SITE}/posts/${slug}/"`), `${slug}: canonical address`);
  }
});

test("?tag= shows the same posts as MCP does for that tag, for every tag in the files", async () => {
  for (const tag of tags) {
    const { posts } = await tool("get_art_posts", { tag, limit: 50 });
    assert.deepEqual(slugs(posts), slugs(articles.filter((article) => article.tags.includes(tag))), tag);
    const shown = await page(`/posts/?${new URLSearchParams({ tag })}`);
    assert.equal(shown.status, 200, tag);
    assert.deepEqual(listed(shown.html), posts.map((post) => post.slug), tag);
  }
});

test("the field cards count the posts of each field, and the field page exists", async () => {
  const { html } = await page("/categories/");
  const cards = [...html.matchAll(/<a class="rs-entry-link" href="(\/arts\/[a-z-]+\/)">([^<]+)<\/a><\/h2><p class="rs-entry-meta">(\d+)/g)];
  assert.ok(cards.length > 0, "at least one field has posts");
  for (const [, href, title, count] of cards) {
    const inField = articles.filter((article) => article.tags.some((tag) => tag.toLowerCase() === title.toLowerCase()));
    assert.equal(Number(count), inField.length, title);
    assert.equal((await send(href)).status, 200, href);
  }
});

test("a search over MCP finds the post by words of its title, and nothing for unknown words", async () => {
  for (const { slug, title, tags: own } of articles) {
    const { results } = await tool("search_art_content", { query: `${title.split(" ")[0]} ${own[0].toUpperCase()}` });
    assert.ok(results.some((result) => result.slug === slug), title);
  }
  assert.deepEqual((await tool("search_art_content", { query: "no-such-word-anywhere" })).results, []);
});
