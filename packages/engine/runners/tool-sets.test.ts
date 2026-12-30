import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { OP_NAMES, OPS, type OpDef, SKILLS } from '@perfect-placement/contracts';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SKILLS_DIR } from './mcp-server.js';
import { EVERYDAY_OPS, HUMAN_STEPS, resolveToolSet, SKILL_OPS } from './tool-sets.js';

const text = (skill: string) =>
  readdirSync(join(DEFAULT_SKILLS_DIR, skill))
    .filter((f) => f !== 'RUNBOOK.md')
    .map((f) => readFileSync(join(DEFAULT_SKILLS_DIR, skill, f), 'utf8'))
    .join('\n');

describe('tool sets', () => {
  it('a skill set holds every op its files name, except the human-only steps', () => {
    for (const skill of SKILLS) {
      const body = text(skill);
      const named = OP_NAMES.filter((op) => new RegExp(`(?<![\\w.])${op.replaceAll('.', '\\.')}(?!\\w)`).test(body));
      const missing = named.filter((op) => !SKILL_OPS[skill].includes(op) && !HUMAN_STEPS.includes(op));
      expect(missing, skill).toEqual([]);
      expect(SKILL_OPS[skill], skill).toContain('runs.finish');
    }
  });

  it('no set offers a human-only op, and everyday holds nothing high impact', () => {
    for (const op of [...EVERYDAY_OPS, ...SKILLS.flatMap((s) => SKILL_OPS[s])])
      expect((OPS[op] as OpDef).humanOnly ?? false, op).toBe(false);
    for (const op of EVERYDAY_OPS) expect((OPS[op] as OpDef).impact, op).not.toBe('high');
  });

  it('resolves names, unions lists, and refuses an unknown name', () => {
    expect(resolveToolSet(undefined)).toBeUndefined();
    expect(resolveToolSet('')).toBeUndefined();
    expect(resolveToolSet('score,all')).toBeUndefined();
    expect([...(resolveToolSet('everyday') ?? [])].sort()).toEqual([...EVERYDAY_OPS].sort());
    expect(resolveToolSet('freshness, research')).toEqual(expect.arrayContaining(['roles.check_freshness', 'companies.dossier.write']));
    expect(() => resolveToolSet('evryday')).toThrow('unknown tool set "evryday"');
    expect(() => resolveToolSet('toString')).toThrow('unknown tool set');
  });
});
