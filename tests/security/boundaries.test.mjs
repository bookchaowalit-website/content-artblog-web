// What the running site must refuse: script from the address bar, files outside the posts, framing by other
// sites, cross-origin reads beyond /api/mcp and a redirect that a caller can steer.
import assert from "node:assert/strict";
import { test } from "node:test";
import { articles, page, post, rpc, send } from "../server/client.mjs";

test("every answer carries the promised headers, also a missing page", async () => {
  for (const path of ["/", "/posts/", `/posts/${articles[0].slug}/`, "/about/", "/api/health/", "/api/mcp/", "/no-such-page/"]) {
    const { headers } = await send(path);
    assert.equal(headers.get("x-content-type-options"), "nosniff", path);
    assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin", path);
    assert.equal(
      headers.get("content-security-policy"),
      "frame-ancestors 'self' https://bookchaowalit.com https://*.bookchaowalit.com",
      path,
    );
  }
});

test("only /api/mcp may be read from another site", async () => {
  for (const path of ["/", "/posts/", "/api/health/"]) {
    const response = await send(path, { headers: { origin: "https://evil.example" } });
    assert.equal(response.headers.get("access-control-allow-origin"), null, path);
  }
});

test("script in the tag never reaches the page as markup", async () => {
  for (const attack of ['"><img src=x onerror=alert(1)>', "</script><script>alert(2)</script>"]) {
    for (const path of ["/posts/", `/posts/${articles[0].slug}/`]) {
      const shown = await page(`${path}?${new URLSearchParams({ tag: attack })}`);
      assert.equal(shown.status, 200, path);
      assert.ok(!shown.html.includes("<img src=x"), `${path}: ${attack}`);
      assert.ok(!shown.html.includes("<script>alert(2)"), `${path}: ${attack}`);
    }
  }
});

test("a slug cannot reach a file outside the posts", async () => {
  const [{ slug: real }] = articles;
  for (const slug of ["../../package", "../../README", "..\\..\\package", `./${real}`, `../posts/${real}`, ""]) {
    const answer = await rpc("tools/call", { name: "get_art_post", arguments: { slug } });
    assert.equal(answer.error?.code, -32602, slug);
    assert.equal(answer.result, undefined, slug);
  }
  for (const path of ["/posts/..%2F..%2Fpackage/", "/posts/%2e%2e%2f%2e%2e%2fREADME/", "/posts/topic/..%2F..%2Fpackage/"]) {
    const { status } = await send(path);
    assert.ok([400, 404].includes(status), `${path}: ${status}`);
  }
});

test("a parse error tells nothing about the server", async () => {
  const text = await (await post("{not json")).text();
  assert.deepEqual(JSON.parse(text), { jsonrpc: "2.0", error: { code: -32700, message: "Parse error", detail: "Invalid JSON-RPC request" } });
});

test("health names the service and the commit only", async () => {
  assert.deepEqual(Object.keys(await (await send("/api/health/")).json()).sort(), ["commit", "service", "status"]);
});

/** Follows redirects that stay on this server and returns the first place outside it, or the path where it ends. */
async function target(path) {
  let at = path;
  for (let hop = 0; hop < 4; hop++) {
    const response = await send(at);
    const location = response.headers.get("location");
    if (!location) return at;
    if (!location.startsWith("/") || location.startsWith("//")) return location;
    at = location;
  }
  return at;
}

test("the old project list always ends on the main site, whatever the caller adds", async () => {
  for (const path of ["/more-projects", "/more-projects/", "/more-projects/?url=https://evil.example&next=//evil.example"]) {
    assert.equal(new URL(await target(path)).origin, "https://bookchaowalit.com", path);
  }
});

test("the trailing-slash redirect never leaves the site", async () => {
  for (const path of ["//evil.example", "/\\evil.example", "/%2F%2Fevil.example", "//evil.example/%2e%2e"]) {
    const end = await target(path);
    assert.ok(end.startsWith("/") && !end.startsWith("//") && !end.startsWith("/\\"), `${path} → ${end}`);
  }
});
