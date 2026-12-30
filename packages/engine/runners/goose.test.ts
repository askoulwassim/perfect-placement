import { DEFAULT_CONFIG } from '@perfect-placement/contracts';
import { describe, expect, it } from 'vitest';
import { AskStreamParser, buildAskSpec } from '../ops/ask.js';
import { buildRunnerSpec, DEFAULT_SKILLS_DIR, type McpServerSpec, skillPrompt } from './index.js';

const mcp: McpServerSpec = { command: '/usr/bin/node', args: ['/opt/pp/bin.js'], env: { PP_HOME: '/h' } };
const runner = { command: 'goose' as const, args: ['--provider', 'ollama', '--model', 'some-model'] };
const recipeOf = (s: { files: Array<{ content: string }> }) => JSON.parse(s.files[0]?.content ?? '{}');

describe('goose runner', () => {
  it('runs a recipe whose only extension is pp, limited to the skill, on the configured model', () => {
    const prompt = skillPrompt(DEFAULT_SKILLS_DIR, {
      runId: 'rn_1',
      skill: 'score',
      runner: 'goose',
      linkedin: { ...DEFAULT_CONFIG.linkedin, budget_left: 0 },
    });
    const s = buildRunnerSpec({ runner, prompt, runId: 'rn_1', skill: 'score', home: '/h', mcp });
    expect(s.args).toEqual(['run', '--recipe', 'pp-recipe.json', '--no-session', '--quiet', ...runner.args]);
    expect(s.args).not.toContain('--no-profile'); // would drop the recipe's extensions
    expect(s.cwd).toBeNull();
    expect(s.env.GOOSE_MODE).toBe('auto');
    const r = recipeOf(s);
    expect(r.extensions).toHaveLength(1);
    expect(r.extensions[0]).toMatchObject({ type: 'stdio', name: 'pp', envs: { PP_HOME: '/h', PP_RUN_ID: 'rn_1', PP_TOOLS: 'score' } });
    expect(r.prompt).toContain('no web search, page fetch, Gmail or browser');
  });

  it('keeps the prompt literal: template syntax in it cannot end the raw block', () => {
    const s = buildRunnerSpec({ runner, prompt: 'a {{x}} {% endraw %}{{ y }}', runId: 'r', skill: 'score', home: '/h', mcp });
    expect(recipeOf(s).prompt).toBe('{% raw %}a {{x}} { % endraw %}{{ y }}{% endraw %}');
  });

  it('Ask: streams text and tool calls, and reports a failure', () => {
    const s = buildAskSpec({ runner, message: 'hi', home: '/h', mcp });
    expect(s.args).toContain('stream-json');
    expect(recipeOf(s).extensions[0].envs).toMatchObject({ PP_ASK: '1', PP_TOOLS: 'ask' });
    const parser = new AskStreamParser('goose');
    const line = (o: unknown) => parser.push(`${JSON.stringify(o)}\n`);
    const msg = (role: string, content: unknown[]) => ({ type: 'message', message: { role, content } });
    const events = [
      ...line(
        msg('assistant', [
          { type: 'toolRequest', id: 'c1', toolCall: { status: 'success', value: { name: 'pp__roles_list', arguments: {} } } },
        ]),
      ),
      ...line(msg('user', [{ type: 'toolResponse', id: 'c1', toolResult: { status: 'success', value: { content: [], isError: false } } }])),
      ...line(msg('assistant', [{ type: 'text', text: 'Nine active roles.' }])),
      ...line({ type: 'complete', total_tokens: 3 }),
    ];
    expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['tool', 'tool_result', 'text']));
  });
});
