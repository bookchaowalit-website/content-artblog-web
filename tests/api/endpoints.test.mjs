// The site's own endpoints: /api/mcp, /api/health and /sitemap.xml. Addresses end in a slash (trailingSlash).
import assert from "node:assert/strict";
import { test } from "node:test";
import { articles, post, rpc, send, tool } from "../server/client.mjs";

test("health: 200 JSON that is never cached, and only GET", async () => {
  const response = await send("/api/health/");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /^application\/json/);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await response.json()).status, "ok");
  assert.equal((await send("/api/health/", { method: "POST" })).status, 405);
});

test("an address without the slash moves to the one with it, and a POST stays a POST", async () => {
  const moved = await send("/api/health");
  assert.equal(moved.status, 308);
  assert.equal(moved.headers.get("location"), "/api/health/");
  const body = JSON.stringify({ jsonrpc: "2.0", id: 9, method: "initialize" });
  const followed = await send("/api/mcp", { method: "POST", body, redirect: "follow", headers: { "content-type": "application/json" } });
  assert.equal((await followed.json()).result.serverInfo.name, "artblog");
});

test("sitemap: 200 XML", async () => {
  const sitemap = await send("/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type"), /xml/);
});

test("MCP: GET describes the server, initialize answers with the caller's id", async () => {
  const about = await (await send("/api/mcp/")).json();
  assert.equal(about.name, "artblog");
  assert.deepEqual(about.availableMethods, ["initialize", "tools/list", "tools/call"]);
  const answer = await rpc("initialize", {}, "call-7");
  assert.equal(answer.id, "call-7");
  assert.equal(answer.result.protocolVersion, "2024-11-05");
});

test("MCP: tools/list names the three tools and what each requires", async () => {
  const { result } = await rpc("tools/list");
  assert.deepEqual(result.tools.map((item) => [item.name, item.inputSchema.required ?? []]), [
    ["get_art_posts", []],
    ["search_art_content", ["query"]],
    ["get_art_post", ["slug"]],
  ]);
});

test("MCP: the limit is kept at 1 or more and defaults to 10", async () => {
  const size = async (limit) => (await tool("get_art_posts", { limit })).posts.length;
  const all = Math.min(10, articles.length);
  assert.equal(await size(1), 1);
  assert.equal(await size(2.9), 2);
  assert.equal(await size(-5), 1);
  assert.equal(await size("many"), all);
  assert.equal(await size(undefined), all);
});

test("MCP: a search without words finds nothing", async () => {
  for (const args of [{}, { query: "" }, { query: "   " }]) assert.deepEqual((await tool("search_art_content", args)).results, []);
});

test("MCP: unknown methods, tools and posts are errors with their codes", async () => {
  assert.equal((await rpc("resources/list")).error.code, -32601);
  assert.equal((await rpc(undefined)).error.code, -32601);
  assert.equal((await rpc("tools/call", { name: "delete_post" })).error.code, -32601);
  const missing = await rpc("tools/call", { name: "get_art_post", arguments: { slug: "no-such-post" } });
  assert.equal(missing.error.code, -32602);
  assert.equal(missing.result, undefined);
});

test("MCP: tools/call without params names the missing tool instead of a parse error", async () => {
  const response = await post(JSON.stringify({ jsonrpc: "2.0", id: 4, method: "tools/call" }));
  assert.equal(response.status, 200);
  const answer = await response.json();
  assert.equal(answer.id, 4);
  assert.equal(answer.error.code, -32601);
});

test("MCP: a body that is not a JSON request is a 400 parse error", async () => {
  for (const body of ["", "{not json", "null", "method=tools/list"]) {
    const response = await post(body);
    assert.equal(response.status, 400, body);
    assert.equal((await response.json()).error.code, -32700, body);
  }
});

test("MCP: other methods are refused, and the preflight allows a browser to call", async () => {
  for (const method of ["PUT", "PATCH", "DELETE"]) assert.equal((await send("/api/mcp/", { method })).status, 405, method);
  const preflight = await send("/api/mcp/", { method: "OPTIONS" });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), "*");
  assert.equal(preflight.headers.get("access-control-allow-methods"), "GET, POST, OPTIONS");
  assert.equal(preflight.headers.get("access-control-allow-headers"), "Content-Type, Authorization");
});
