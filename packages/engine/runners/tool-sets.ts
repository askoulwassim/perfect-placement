import { OP_NAMES, type OpName, SKILLS, type Skill } from '@perfect-placement/contracts';

/*
 * Named tool sets: which ops the pp MCP server offers when it is started with PP_TOOLS (or --tools). Unset = every op,
 * as before. Small local models choose badly between 69 tools, so a run on one gets only what its skill calls, and a
 * plain conversation gets `everyday`. The server enforces the set on tools/list and tools/call: a tool outside it does
 * not exist for that session. Policy (requires_human, human-only ops) still applies inside every op.
 */

/** The ops each skill's SKILL.md calls, plus starting and finishing its run (tool-sets.test.ts keeps them in step). */
export const SKILL_OPS: Readonly<Record<Skill, readonly OpName[]>> = {
  onboard: [
    'profile.get',
    'onboard.state',
    'onboard.ingest_resume',
    'onboard.answer',
    'onboard.extract',
    'onboard.propose_questions',
    'onboard.calibrate',
    'onboard.confirm',
    'vault.read',
    'runs.start',
    'runs.finish',
  ],
  scout: ['profile.get', 'config.get', 'scout.plan', 'scout.watchlist_scan', 'roles.add', 'vault.read', 'runs.start', 'runs.finish'],
  score: ['profile.get', 'roles.list', 'roles.get', 'roles.score', 'roles.reevaluate_filters', 'vault.read', 'runs.start', 'runs.finish'],
  freshness: ['roles.check_freshness', 'decisions.resolve', 'decisions.undo', 'runs.start', 'runs.finish'],
  research: ['roles.get', 'companies.dossier.write', 'runs.start', 'runs.finish'],
  // Marking a role submitted is the human's: SKILL.md names the op only to say so.
  tailor: ['profile.get', 'roles.get', 'roles.check_freshness', 'apply.tailor', 'vault.read', 'runs.start', 'runs.finish'],
  connect: [
    'roles.get',
    'apply.skip_connect',
    'people.find',
    'people.set_path',
    'people.classify',
    'people.find_email',
    'people.fallback',
    'outreach.draft',
    'outreach.get',
    'outreach.to_gmail',
    'runs.start',
    'runs.finish',
  ],
  fill: [
    'profile.get',
    'roles.get',
    'apply.fill',
    'apply.set_questions',
    'apply.render_documents',
    'apply.fill_done',
    'vault.read',
    'runs.start',
    'runs.finish',
  ],
  inbox: ['roles.list', 'inbox.ingest', 'runs.start', 'runs.finish'],
  learn: ['profile.get', 'profile.propose_diff', 'profile.apply_diff', 'profile.learn', 'runs.start', 'runs.finish'],
  voice: ['profile.get', 'profile.apply_diff', 'profile.propose_voice', 'runs.start', 'runs.finish'],
};

/** Ops a skill's text names but its set leaves out on purpose: human-only steps. */
export const HUMAN_STEPS: readonly OpName[] = ['apply.mark_submitted', 'outreach.send'];

/** What a conversation about the job search needs: see it, look for more, check it is current. */
export const EVERYDAY_OPS: readonly OpName[] = [
  'pipeline.summary',
  'roles.list',
  'roles.get',
  'roles.check_freshness',
  'scout.watchlist_scan',
  'decisions.queue',
  'profile.get',
];

/** What the Ask panel's prompt names (ops/ask.ts): everyday, the lists it answers from, and handing work to a skill run. */
export const ASK_OPS: readonly OpName[] = [...EVERYDAY_OPS, 'runs.list', 'runs.start', 'contacts.get', 'outreach.list', 'apply.fill'];

export const TOOL_SET_NAMES = ['all', 'everyday', 'ask', ...SKILLS] as const;

/** The ops of a comma-separated list of set names. Undefined = every op. An unknown name throws. */
export function resolveToolSet(spec: string | undefined): readonly OpName[] | undefined {
  const names = (spec ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (names.length === 0 || names.includes('all')) return undefined;
  const ops = new Set<OpName>();
  for (const name of names) {
    const set =
      name === 'everyday' ? EVERYDAY_OPS : name === 'ask' ? ASK_OPS : Object.hasOwn(SKILL_OPS, name) ? SKILL_OPS[name as Skill] : undefined;
    if (!set) throw new Error(`unknown tool set "${name}": use ${TOOL_SET_NAMES.join(', ')}`);
    for (const op of set) ops.add(op);
  }
  return OP_NAMES.filter((op) => ops.has(op));
}
