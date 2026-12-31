import { NextRequest, NextResponse } from 'next/server';
import { getAllPosts, getPostBySlug } from '@/lib/mdx';

// MCP Server implementation for Art Blog
// This provides MCP endpoints for accessing art blog content

// Node runtime (not edge): the tools read the post files through lib/mdx.

const SERVER_INFO = {
  name: 'artblog',
  version: '1.0.0',
  description: 'Art Blog MCP Server - Creative arts content platform'
};

const TOOLS = [
  {
    name: 'get_art_posts',
    description: 'Fetch art blog posts with optional filtering',
    inputSchema: {
      type: 'object',
      properties: {
        tag: { type: 'string', description: 'Filter by tag' },
        limit: { type: 'number', description: 'Number of posts to return', default: 10 }
      }
    }
  },
  {
    name: 'search_art_content',
    description: 'Search art blog content by keywords',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' }
      },
      required: ['query']
    }
  },
  {
    name: 'get_art_post',
    description: 'Get a specific art blog post by slug',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Post slug' }
      },
      required: ['slug']
    }
  }
];

const summary = (post: { slug: string; title: string; date: string; tags: string[]; summary: string }) => ({
  slug: post.slug, title: post.title, date: post.date, tags: post.tags, summary: post.summary,
});

const textResult = (id: unknown, value: unknown) => NextResponse.json({
  jsonrpc: '2.0',
  id: id,
  result: { content: [{ type: 'text', text: JSON.stringify(value) }] }
});

// Handle GET requests - return server info
export async function GET() {
  return NextResponse.json({
    ...SERVER_INFO,
    endpoints: {
      mcp: '/api/mcp',
      documentation: '/'
    },
    usage: {
      method: 'POST',
      contentType: 'application/json',
      example: {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize'
      }
    },
    availableMethods: ['initialize', 'tools/list', 'tools/call']
  });
}

// Handle POST requests - MCP protocol
async function handleMCPRequest(request: NextRequest) {
  try {
    const body = await request.json();
    const { method, params, id } = body;

    switch (method) {
      case 'initialize':
        return NextResponse.json({
          jsonrpc: '2.0',
          id: id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: {
              tools: {}
            },
            serverInfo: SERVER_INFO
          }
        });

      case 'tools/list':
        return NextResponse.json({
          jsonrpc: '2.0',
          id: id,
          result: { tools: TOOLS }
        });

      case 'tools/call':
        const { name, arguments: toolArgs } = params ?? {};

        // Handle tool calls
        switch (name) {
          case 'get_art_posts': {
            const tag = typeof toolArgs?.tag === 'string' ? toolArgs.tag : '';
            const limit = Math.min(50, Math.max(1, Math.floor(Number(toolArgs?.limit ?? 10)) || 10));
            const posts = (await getAllPosts()).filter((post) => !tag || post.tags.includes(tag)).slice(0, limit);
            return textResult(id, { posts: posts.map(summary) });
          }

          case 'search_art_content': {
            const words = String(toolArgs?.query ?? '').toLowerCase().split(/\s+/).filter(Boolean);
            const results = words.length === 0 ? [] : (await getAllPosts()).filter((post) => {
              const haystack = [post.title, post.summary, ...post.tags].join(' ').toLowerCase();
              return words.every((word) => haystack.includes(word));
            });
            return textResult(id, { query: toolArgs?.query ?? '', results: results.map(summary) });
          }

          case 'get_art_post': {
            const slug = String(toolArgs?.slug ?? '');
            const known = (await getAllPosts()).some((post) => post.slug === slug);
            if (!known) return NextResponse.json({ jsonrpc: '2.0', id: id, error: { code: -32602, message: `Post not found: ${slug}` } });
            const post = await getPostBySlug(slug);
            return textResult(id, { post: { ...summary(post), content: post.content } });
          }

          default:
            return NextResponse.json({
              jsonrpc: '2.0',
              id: id,
              error: {
                code: -32601,
                message: `Tool ${name} not found`
              }
            });
        }

      default:
        return NextResponse.json({
          jsonrpc: '2.0',
          id: id,
          error: {
            code: -32601,
            message: 'Method not found'
          }
        });
    }
  } catch (error) {
    return NextResponse.json({
      jsonrpc: '2.0',
      error: {
        code: -32700,
        message: 'Parse error',
        detail: 'Invalid JSON-RPC request'
      }
    }, { status: 400 });
  }
}

export { handleMCPRequest as POST };
