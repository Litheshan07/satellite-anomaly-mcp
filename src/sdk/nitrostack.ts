import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, ListResourcesRequestSchema, ReadResourceRequestSchema, ListPromptsRequestSchema, GetPromptRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import * as http from 'http';

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: any;
  handler: (args: any) => Promise<any>;
}

export interface ResourceDefinition {
  uri: string;
  name: string;
  mimeType: string;
  description: string;
  handler: () => Promise<{ contents: Array<{ uri: string; mimeType: string; text: string }> }>;
}

export interface PromptDefinition {
  name: string;
  description: string;
  arguments?: Array<{ name: string; description: string; required?: boolean }>;
  handler: (args: any) => Promise<{ messages: Array<{ role: string; content: { type: string; text: string } }> }>;
}

export class NitroServer {
  private server: Server;
  private tools: Map<string, ToolDefinition> = new Map();
  private resources: Map<string, ResourceDefinition> = new Map();
  private prompts: Map<string, PromptDefinition> = new Map();

  constructor(options: { name: string; version: string; description: string }) {
    this.server = new Server(
      { name: options.name, version: options.version },
      { capabilities: { tools: {}, resources: {}, prompts: {} } }
    );

    this.setupHandlers();
  }

  public registerTool(tool: ToolDefinition) {
    this.tools.set(tool.name, tool);
  }

  public registerResource(resource: ResourceDefinition) {
    this.resources.set(resource.uri, resource);
  }

  public registerPrompt(prompt: PromptDefinition) {
    this.prompts.set(prompt.name, prompt);
  }

  public getTools(): ToolDefinition[] {
    return Array.from(this.tools.values());
  }

  public getResources(): ResourceDefinition[] {
    return Array.from(this.resources.values());
  }

  public getPrompts(): PromptDefinition[] {
    return Array.from(this.prompts.values());
  }

  private setupHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: this.getTools().map(t => ({
          name: t.name,
          description: t.description,
          inputSchema: t.parameters
        }))
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const tool = this.tools.get(request.params.name);
      if (!tool) {
        throw new Error(`Tool ${request.params.name} not found`);
      }
      const result = await tool.handler(request.params.arguments || {});
      return {
        content: [
          {
            type: 'text',
            text: typeof result === 'string' ? result : JSON.stringify(result, null, 2)
          }
        ]
      };
    });

    this.server.setRequestHandler(ListResourcesRequestSchema, async () => {
      return {
        resources: this.getResources().map(r => ({
          uri: r.uri,
          name: r.name,
          mimeType: r.mimeType,
          description: r.description
        }))
      };
    });

    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      const resource = this.resources.get(request.params.uri);
      if (!resource) {
        throw new Error(`Resource ${request.params.uri} not found`);
      }
      return await resource.handler();
    });

    this.server.setRequestHandler(ListPromptsRequestSchema, async () => {
      return {
        prompts: this.getPrompts().map(p => ({
          name: p.name,
          description: p.description,
          arguments: p.arguments
        }))
      };
    });

    this.server.setRequestHandler(GetPromptRequestSchema, async (request) => {
      const prompt = this.prompts.get(request.params.name);
      if (!prompt) {
        throw new Error(`Prompt ${request.params.name} not found`);
      }
      return await prompt.handler(request.params.arguments || {});
    });
  }

  public async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error(`[NitroStack] MCP Server started over official MCP STDIO transport.`);

    const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
    const httpServer = http.createServer((req, res) => {
      if (req.url === '/health' || req.url === '/' || req.url === '/ping') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'ok',
          server: 'satellite-fault-isolation',
          version: '1.0.0',
          mcp: true
        }));
      } else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not Found' }));
      }
    });

    httpServer.listen(port, () => {
      console.error(`[NitroStack] Container HTTP endpoint active & listening on port ${port}`);
    });
  }
}
