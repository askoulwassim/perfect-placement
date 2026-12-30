import type { AskChatEvent } from '@perfect-placement/contracts';
import { isObj, type Obj, str } from './json.js';
import { MCP_SERVER_NAME } from './mcp-server.js';
import { PORTABLE_TEXT } from './portable-text.js';
import type { AskContext, AskLineParser, AskSpec, McpServerSpec, RunContext, RunnerBinding, RunnerFile, RunnerSpec } from './types.js';

/*
 * goose: `goose run --recipe`, checked against goose 1.34. goose brings any model, including one on this computer
 * (`config.runner.args`: ["--provider", "ollama", "--model", "<model>"]; without them, goose's own configured model).
 *
 * The recipe is the permission: a recipe that lists extensions loads only those, so the session has the pp MCP tools
 * and none of goose's own (no shell, no file tools) even when the user's goose profile enables them. Do not add
 * `--no-profile`: it drops the recipe's extensions too. The pp server is started with the skill's tool set
 * (tool-sets.ts), since small models choose badly between every op. No web, Gmail or browser tools are bound yet.
 */

const RECIPE_FILE = 'pp-recipe.json';
/** Seconds goose waits for one pp tool call. */
const TOOL_TIMEOUT_S = 300;

/** goose renders a recipe as a template first: keep our text literal, and unable to close the raw block. */
const literal = (text: string): string => `{% raw %}${text.replaceAll('{%', '{ %')}{% endraw %}`;

function recipe(title: string, server: McpServerSpec, tools: string, prompt: string): RunnerFile {
  return {
    path: RECIPE_FILE,
    content: `${JSON.stringify(
      {
        version: '1.0.0',
        title,
        description: 'Perfect Placement headless session',
        prompt: literal(prompt),
        extensions: [
          {
            type: 'stdio',
            name: MCP_SERVER_NAME,
            description: 'Perfect Placement',
            cmd: server.command,
            args: server.args,
            envs: { ...server.env, PP_TOOLS: tools },
            timeout: TOOL_TIMEOUT_S,
          },
        ],
      },
      null,
      2,
    )}\n`,
  };
}

/** `auto`: a headless session cannot answer an approval prompt; PP's own policy still applies inside every op. */
const gooseEnv = (env: Record<string, string>): Record<string, string> => ({ ...env, GOOSE_MODE: 'auto' });

function run(opts: RunContext): RunnerSpec {
  return {
    runId: opts.runId,
    command: 'goose',
    args: ['run', '--recipe', RECIPE_FILE, '--no-session', '--quiet', ...opts.extra],
    // The recipe is read from the working directory: a fresh temp dir per run.
    cwd: null,
    env: gooseEnv(opts.env),
    files: [recipe(`pp ${opts.skill}`, opts.server, opts.skill, opts.prompt)],
  };
}

function ask(opts: AskContext): AskSpec {
  return {
    command: 'goose',
    args: ['run', '--recipe', RECIPE_FILE, '--no-session', '--quiet', '--output-format', 'stream-json', ...opts.extra],
    cwd: null,
    env: gooseEnv(opts.env),
    files: [recipe('pp ask', opts.server, 'ask', opts.replay)],
  };
}

/** goose `stream-json`: messages holding text, tool requests and tool responses, then `complete` or `error`. */
function askParser(): AskLineParser {
  return (j: Obj, s): AskChatEvent[] => {
    if (j.type === 'complete') {
      s.finish();
      return [];
    }
    if (j.type === 'error') {
      s.finish(str(j.error) ?? str(j.message) ?? '');
      return [];
    }
    const message = j.type === 'message' && isObj(j.message) ? j.message : {};
    const content = Array.isArray(message.content) ? (message.content as unknown[]) : [];
    return content.flatMap((c): AskChatEvent[] => {
      if (!isObj(c)) return [];
      if (c.type === 'text') return message.role === 'assistant' ? s.text(str(c.text) ?? '') : [];
      const id = str(c.id) ?? '';
      if (c.type === 'toolRequest') {
        const value = isObj(c.toolCall) && isObj(c.toolCall.value) ? c.toolCall.value : {};
        return s.tool(id, (str(value.name) ?? 'tool').replace(/^pp__/, 'pp-'));
      }
      if (c.type === 'toolResponse') {
        const result = isObj(c.toolResult) ? c.toolResult : {};
        const value = isObj(result.value) ? result.value : {};
        return s.result(id, result.status === 'success' && value.isError !== true, value);
      }
      return [];
    });
  };
}

export const goose: RunnerBinding = {
  command: 'goose',
  grants: () => [],
  text: PORTABLE_TEXT,
  toolsPhrase: () => '',
  preamble: () => [
    'This session has only the pp tools: no web search, page fetch, Gmail or browser. Do the steps the pp tools can do and skip the ones that need anything else. If the skill cannot produce its result without them, finish with status "error" and error "setup required: <capability>".',
    '',
  ],
  run,
  ask,
  askParser,
};
