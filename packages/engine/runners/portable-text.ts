import { CAPABILITIES, type Capability } from './grants.js';
import type { PromptText } from './text.js';

/*
 * Text that names no assistant: what the packaged skills say (scripts/build-package.mjs), because one package is
 * installed in several assistants, and what a runner without its own web, Gmail or browser tools says (goose).
 */

const PORTABLE_TOOL: Readonly<Record<Capability, string>> = {
  'web.search': 'web search',
  'web.fetch': 'web page fetch',
  'gmail.search': 'Gmail search',
  'gmail.thread': 'Gmail read thread',
  'gmail.message': 'Gmail read message',
  'gmail.create_draft': 'Gmail create draft',
  'gmail.get_draft': 'Gmail read draft',
  'gmail.update_draft': 'Gmail update draft recipient',
  'browser.tabs': 'browser list tabs',
  'browser.new_tab': 'browser open tab',
  'browser.close_tab': 'browser close tab',
  'browser.navigate': 'browser go to URL',
  'browser.text': 'browser read page text',
  'browser.tree': 'browser read page structure',
  'browser.find': 'browser find element',
  'browser.fill': 'browser fill field',
  'browser.upload': 'browser upload file',
};

const SETUP =
  'finish with `runs.finish { run_id, status: "error", error: "setup required: <capability>", note: "<what to connect>" }`. Never work around it.';

export const PORTABLE_TEXT: PromptText = {
  ...(Object.fromEntries(
    CAPABILITIES.flatMap((c) => [
      [c, PORTABLE_TOOL[c]],
      [`tool:${c}`, PORTABLE_TOOL[c]],
    ]),
  ) as Record<Capability | `tool:${Capability}`, string>),
  'tool:pp': 'the Perfect Placement (pp) tools',
  'browser.name': "this assistant's browser tool",
  'browser.none': 'No browser tool in this session',
  'browser.read': "the browser tool's page reading",
  'browser.locate': "the browser tool's element search",
  'browser.locate_plain': "the browser tool's element search",
  'browser.upload_paths': 'the file paths',
  'browser.files_access': "this assistant's file access",
  'connector.tools': `The names above are capabilities, not literal tool names: use whichever connected tool does that job. If this assistant has none and the step cannot be done without it, ${SETUP}`,
  'connector.missing':
    'If a capability this skill needs is not connected, finish with runs.finish { run_id: "{{run_id}}", status: "error", error: "setup required: <capability>", note: "<what to connect>" }. Never work around it.',
  'connector.not_loaded': 'not connected in this session: finish with `error: "setup required: <capability>"` (Tools below)',
  'missing.error': 'error: "setup required: ',
  'missing.retry_step': '',
  'gmail.draft_tool': 'Gmail create draft',
  'gmail.source': 'use the Gmail tool connected to this assistant (its create draft capability).',
  'gmail.connector_note': ' (the Gmail tool connected to this assistant)',
  'gmail.other_clients': '',
  'connect.draft_retry': '; it is not retried: Gmail needs connecting first, then the step can run again.',
  'connect.tools_note':
    'Use the browser only when `config.linkedin.mode` is `live` (`off` or `dry-run`: no browser, report `skipped`). In the browser only read and go to URLs: never click, type, message or connect. Gmail is read-only here except the draft: never send, reply, forward, update or delete a draft, trash, mark spam or label.',
  'fill.tools_note': 'Without the fill assist never fill fields or upload. Never click, press a key or submit, and use no Gmail.',
  'voice.tools_note':
    'Use the browser only when `config.linkedin.mode` is `live`, and only to read and go to URLs. Gmail is read-only here.',
  'fill.missing':
    'A required browser tool missing or denied: do not work around it; finish as error with the tool named, the Answers stay saved.',
};
