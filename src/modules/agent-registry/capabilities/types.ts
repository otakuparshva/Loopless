// Shared types for deterministic agent capabilities.

export type FileKind = "csv" | "txt" | "md" | "json";

export type InputFile = { name: string; kind: FileKind; text: string };

export type ReportBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] }
  | { type: "table"; columns: string[]; rows: string[][] };

export type VerificationCheck = { name: string; passed: boolean; detail: string };

export type CapabilityResult = {
  /** One-sentence outcome in business language. */
  summary: string;
  report: ReportBlock[];
  checks: VerificationCheck[];
  warnings: string[];
  data: Record<string, unknown>;
};

export type ConfigField = {
  key: string;
  label: string;
  help: string;
  /** Maximum length of the text value. */
  maxLength: number;
  /**
   * How the setting is entered. "condition" is a column, a comparison and a value, stored
   * as "column|operator|value". Defaults to a one-line text box.
   */
  type?: "text" | "textarea" | "select" | "condition";
  options?: Array<{ value: string; label: string }>;
  required?: boolean;
};

export type Capability = {
  key: string;
  label: string;
  description: string;
  inputs: { kinds: FileKind[]; min: number; max: number; help: string };
  /** Optional settings a custom agent may fix in its configuration. */
  configFields: ConfigField[];
  /** Words used to suggest this capability from a task description. Not AI. */
  keywords: string[];
  /** Building blocks for new agents are offered first when creating an agent. */
  builder?: boolean;
  /** Checks a configuration before an agent is saved. Returns a message for the user, or null. */
  validateConfig?: (config: Record<string, string>) => string | null;
  /** Rewrites settings that behave the same into one form (for example, letter case) before saving. */
  canonicalConfig?: (config: Record<string, string>) => Record<string, string>;
  run: (files: InputFile[], config: Record<string, string>) => CapabilityResult;
};

/** Raised for problems with the user's input. The message is shown to the user. */
export class CapabilityInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CapabilityInputError";
  }
}
