/** Must match the rovo:agent module in manifest.yml. */
export const AGENT_KEY = 'a11y-gate-agent';
export const AGENT_NAME = 'A11y Gate';

export const checkPrompt = (issueKey: string) => `Check ${issueKey} for accessibility gaps.`;
