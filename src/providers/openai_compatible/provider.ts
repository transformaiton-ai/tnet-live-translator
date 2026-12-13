// src/providers/openai_compatible/provider.ts
//
// A service that speaks OpenAI's chat-completions protocol (OpenRouter, DeepSeek, a local Ollama or LM Studio…),
// translating what another provider heard (spec 2026-11-22 §2, §4, §8): one unit, translation alone, at the address
// the user enters, with a key when the service needs one. Its requests are sent from the desktop app's main process
// (a third-party server need not answer the packaged page's CORS), so it is offered in the desktop app only, and
// refused without a request anywhere else. Its options are the translation's model and reasoning; it may list no
// model, and then the model is typed. For it the lowest reasoning means none is sent (its models are unknown).
//
// Transformaiton: in TNet Live Translator this provider is "Claude or ChatGPT (your plan)". Its address is fixed to
// the plan bridge (http://alo.plan/v1, answered inside the app by electron/tnet-plan-bridge.js through the customer's
// own Claude Code or Codex app), so there is no address or key to enter: the customer's plan does the work.
import { Sparkles } from 'lucide-react';
import { textModelSettingsView } from '../../components/providers/TextModelSettings';
import { TL } from '../../lib/lineup/types';
import type { UnitDefinition } from '../../lib/run/types';
import type { CredentialsMissing, Provider } from '../../lib/provider/types';
import { createTextModelCheck, type TextModelCheckDeps } from '../../lib/textModel/check';
import { textModelLanguages } from '../../lib/textModel/languages';
import type { TextModelSessionDeps } from '../../lib/textModel/translation';
import {
  migrateTextModelSettings, textModelTranslationUnit, TEXT_MODEL_CHECK_READS, TEXT_MODEL_DEFAULTS,
  type TextModelSettings,
} from '../../lib/textModel/unit';
import { createCompatibleTextTranslation, type CompatibleTextConfig, type CompatibleTextCredentials } from './adapter';

export const OPENAI_COMPATIBLE = 'openai_compatible';
/** No address entered: said where the key would be, in Accounts and keys. */
export const ADDRESS_MISSING = 'address_missing';
/** An address that cannot be used (not https off this computer, a name and password in it…), in the client's words. */
export const ADDRESS_INVALID = 'address_invalid';
/** Transformaiton: the plan bridge's address. Answered in the app's main process, never sent over the network. */
export const PLAN_BASE_URL = 'http://alo.plan/v1';
/** Transformaiton: the fastest model for live translation, the best one for notes and the recap. */
const PLAN_DEFAULTS: TextModelSettings = {
  ...TEXT_MODEL_DEFAULTS,
  translationModel: { listed: 'claude-haiku', typed: '' },
  notesModel: { listed: 'claude-sonnet', typed: '' },
};

/** Its one unit, its session over `deps.transport` (a test's fake) or the desktop app's main process. */
export function createCompatibleTextUnit(deps: TextModelSessionDeps = {}): UnitDefinition<TextModelSettings, CompatibleTextCredentials, CompatibleTextConfig> {
  return textModelTranslationUnit('compatible', createCompatibleTextTranslation(deps));
}

/** Its readiness: the service's models (none is no failure), and the chosen model asked once with the chosen reasoning. */
export function createCompatibleTextCheck(deps: TextModelCheckDeps = {}) {
  return createTextModelCheck(OPENAI_COMPATIBLE, 'compatible', 'Claude or ChatGPT', deps);
}

/** A stored model choice that names nothing yet. */
function isUnset(stored: unknown): boolean {
  if (stored === null || typeof stored !== 'object') return true;
  const { listed, typed } = stored as { listed?: unknown; typed?: unknown };
  return !listed && !typed;
}

export const openaiCompatibleProvider: Provider<TextModelSettings, CompatibleTextCredentials, CompatibleTextConfig> & { id: 'openai_compatible' } = {
  id: 'openai_compatible',
  kind: 'online',
  platforms: ['electron'],
  icon: Sparkles,

  // Not `openaiCompatible`: that prefix is the retired OpenAI Compatible's (its endpoint, its key), which nothing here
  // should read or send to the address entered now.
  settings: { key: 'compatibleText', defaults: PLAN_DEFAULTS, migrate: (stored) => ({ ...PLAN_DEFAULTS, ...migrateTextModelSettings(stored), ...(isUnset(stored.translationModel) ? { translationModel: PLAN_DEFAULTS.translationModel } : {}), ...(isUnset(stored.notesModel) ? { notesModel: PLAN_DEFAULTS.notesModel } : {}) }) },
  Settings: textModelSettingsView('compatible'),
  settingsStages: [TL],

  // Transformaiton: nothing to enter. The address is the plan bridge's, and the plan needs no key.
  credentials: {
    keys: [],
    fields: () => [],
    read: (): CompatibleTextCredentials | CredentialsMissing => ({ baseUrl: PLAN_BASE_URL }),
  },
  check: createCompatibleTextCheck(),
  // The address and the key are credentials: a change of either checks again by itself.
  checkReads: TEXT_MODEL_CHECK_READS,

  languages: textModelLanguages,

  units: [createCompatibleTextUnit()],
};
