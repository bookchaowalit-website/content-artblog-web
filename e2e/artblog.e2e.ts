import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, open, ready, test } from "./fixtures";

// What the site should show is read from the post files themselves, not from the app.
const dir = join(__dirname, "..", "content", "posts");
const posts = readdirSync(dir)
  .filter((file) => file.endsWith(".mdx"))
  .map((file) => {
    const text = readFileSync(join(dir, file), "utf8");
    const field = (name: string) =>
      text
        .split("\n")
        .find((line) => line.startsWith(`${name}: `))!
        .slice(name.length + 2);
    return {
      slug: file.replace(/\.mdx$/, ""),
      title: JSON.parse(field("title")) as string,
      date: JSON.parse(field("date")) as string,
      tags: JSON.parse(field("tags")) as string[],
    };
  })
  .sort((a, b) => (a.date < b.date ? 1 : -1));
const tagged = (tag: string) => posts.filter((post) => post.tags.includes(tag));
const rpc = (method: string, params?: unknown) => ({ jsonrpc: "2.0", id: 7, method, params });

test("home: the newest post is featured and every art field is listed with its article count", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("ดัชนีความรู้");
  await expect(page.getByRole("link", { name: `อ่านบทความทั้งหมด (${posts.length})` })).toBeVisible();
  await expect(page.locator("#featured-title")).toHaveText(posts[0].title);
  await expect(page.getByRole("heading", { name: "Illustration", exact: true })).toBeVisible();
  const fields = page.locator("article.art-field");
  await expect(fields).toHaveCount(8);
  await expect(fields.filter({ hasText: "Illustration" }).first()).toContainText(
    `${tagged("Illustration").length} บทความ`,
  );
  // A field with no article is not a link and says so.
  const painting = fields.filter({ has: page.getByRole("heading", { name: "Painting" }) });
  await expect(painting).toContainText("ยังไม่มีบทความ");
  await expect(painting.getByRole("link")).toHaveCount(0);
});

test("posts: a topic chip filters the list, the choice survives reload, and the post keeps its topic for Back and Next", async ({
  page,
}) => {
  await open(page, "/posts/");
  await expect(
    page.getByRole("status").filter({ hasText: `${posts.length} บทความ` }),
  ).toBeVisible();
  const illustration = tagged("Illustration");
  await page
    .getByRole("link", { name: /^Illustration/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/posts\/\?tag=Illustration/);
  await expect(
    page.getByRole("status").filter({ hasText: `แสดง ${illustration.length} จาก ${posts.length}` }),
  ).toBeVisible();
  await expect(page.locator("main article h2, main article h3")).toHaveCount(illustration.length);

  await page.reload();
  await ready(page);
  await expect(
    page.getByRole("status").filter({ hasText: `แสดง ${illustration.length} จาก ${posts.length}` }),
  ).toBeVisible();

  // open the second one: Back returns to the topic, Previous and Next stay inside it
  await page.getByRole("link", { name: illustration[1].title }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(illustration[1].title);
  await expect(page).toHaveURL(/tag=Illustration/);
  const pager = page.getByRole("navigation", { name: "บทความอื่น" });
  await expect(pager.getByRole("link", { name: illustration[0].title.slice(0, 20) })).toBeVisible();
  await expect(pager.getByRole("link", { name: illustration[2].title.slice(0, 20) })).toBeVisible();
  await page.getByRole("link", { name: "หัวข้อ “Illustration”" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: `แสดง ${illustration.length}` }),
  ).toBeVisible();

  await page.getByRole("link", { name: /^ทั้งหมด/ }).click();
  await expect(
    page.getByRole("status").filter({ hasText: `${posts.length} บทความ` }),
  ).toBeVisible();
});

test("a post page shows its title, tags, headings and a way on, and an unknown post is a real 404", async ({
  page,
  request,
}) => {
  const post = posts[0];
  await open(page, `/posts/${post.slug}/`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(post.title);
  for (const tag of post.tags)
    await expect(page.getByText(tag, { exact: true }).first()).toBeVisible();
  await expect(page.locator("main h2").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "บทความทั้งหมด" }).first()).toBeVisible();

  const missing = await request.get("/posts/no-such-post/");
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("ไม่พบหน้านี้");
});

test("art fields: a field with articles opens its page and the pager walks to the next field", async ({
  page,
}) => {
  await open(page, "/categories/");
  await expect(page.getByRole("status").filter({ hasText: "8 สาขา" })).toBeVisible();
  await page.getByRole("link", { name: "Illustration", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Illustration");
  await ready(page);
  await page
    .getByRole("navigation", { name: "สาขาอื่น" })
    .getByRole("link", { name: /Graphic Design/ })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Graphic Design");
  await page.getByRole("link", { name: "สาขาศิลปะทั้งหมด" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("สาขาศิลปะ");
});

test("the top bar reaches every section by keyboard and the about page loads", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "เกี่ยวกับ" }).first().focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("เกี่ยวกับ");
  await expect(
    page.getByRole("link", { name: "Skip to content" }).or(page.locator('a[href="#main"]')).first(),
  ).toBeAttached();
});

test("MCP: lists its tools and answers with the real posts, with a clear error for the unknown", async ({
  request,
}) => {
  const call = async (body: unknown) => (await request.post("/api/mcp/", { data: body })).json();
  const text = (answer: { result: { content: { text: string }[] } }) =>
    JSON.parse(answer.result.content[0].text);

  const listed = await call(rpc("tools/list"));
  expect(listed.result.tools.map((tool: { name: string }) => tool.name)).toEqual([
    "get_art_posts",
    "search_art_content",
    "get_art_post",
  ]);

  const all = text(await call(rpc("tools/call", { name: "get_art_posts", arguments: {} })));
  expect(all.posts.map((post: { slug: string }) => post.slug)).toEqual(
    posts.map((post) => post.slug),
  );
  const some = text(
    await call(
      rpc("tools/call", { name: "get_art_posts", arguments: { tag: "Illustration", limit: 2 } }),
    ),
  );
  expect(some.posts.map((post: { slug: string }) => post.slug)).toEqual(
    tagged("Illustration")
      .slice(0, 2)
      .map((post) => post.slug),
  );

  const found = text(
    await call(
      rpc("tools/call", { name: "search_art_content", arguments: { query: "photography" } }),
    ),
  );
  expect(found.results.map((post: { slug: string }) => post.slug)).toContain(
    posts.find((post) => post.tags.includes("Photography"))!.slug,
  );
  const none = text(
    await call(
      rpc("tools/call", { name: "search_art_content", arguments: { query: "zzz-not-there" } }),
    ),
  );
  expect(none.results).toEqual([]);

  const one = text(
    await call(rpc("tools/call", { name: "get_art_post", arguments: { slug: posts[0].slug } })),
  );
  expect(one.post.title).toBe(posts[0].title);
  expect(one.post.content.length).toBeGreaterThan(100);
  const missing = await call(
    rpc("tools/call", { name: "get_art_post", arguments: { slug: "no-such-post" } }),
  );
  expect(missing.error.message).toMatch(/not found/i);
  const unknown = await call(rpc("tools/call", { name: "nope", arguments: {} }));
  expect(unknown.error.code).toBe(-32601);
  const bad = await request.post("/api/mcp/", {
    data: Buffer.from("{broken"),
    headers: { "content-type": "application/json" },
  });
  expect(bad.status()).toBe(400);
});

test("MCP: other sites may call it from a browser (CORS)", async ({ request }) => {
  const answer = await request.post("/api/mcp/", { data: rpc("initialize") });
  expect(answer.headers()["access-control-allow-origin"]).toBe("*");
  expect((await answer.json()).result.serverInfo.name).toBe("artblog");
});

test("security headers, 404 page, redirect of the old list, sitemap, robots and health", async ({
  request,
}) => {
  const home = await request.get("/");
  expect(home.headers()).toMatchObject({
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  });
  expect(home.headers()["content-security-policy"]).toContain("frame-ancestors 'self'");
  expect((await request.get("/no-such-page/")).status()).toBe(404);
  const moved = await request.get("/more-projects/", { maxRedirects: 0 });
  expect(moved.status()).toBe(308);
  expect(moved.headers().location).toBe("https://bookchaowalit.com/");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const post of posts) expect(sitemap).toContain(`/posts/${post.slug}`);
  expect((await request.get("/robots.txt")).status()).toBe(200);
  expect((await (await request.get("/api/health")).json()).status).toBe("ok");
});
