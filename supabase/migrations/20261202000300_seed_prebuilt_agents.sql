-- Prebuilt specialist agents maintained by Loopless (agent.md section 3).
-- They run deterministic capabilities implemented in src/modules/agent-registry/capabilities.
-- The fingerprint must match fingerprintFor(capability, config) in
-- src/modules/agent-registry/fingerprint.ts: sha256 of "<capability>|<canonical JSON config>".

insert into public.agents (tenant_id, slug, name, purpose, capability, config, fingerprint, risk)
values
  (null, 'spreadsheet-summary', 'Spreadsheet summary',
   'Reads a CSV file and reports its columns, row count, empty values and totals for numeric columns.',
   'csv.summary', '{}'::jsonb, encode(sha256(convert_to('csv.summary|{}', 'UTF8')), 'hex'), 'low'),
  (null, 'sales-comparison', 'Period comparison',
   'Compares two CSV files, such as two months of sales, and explains what was added, removed and how totals changed.',
   'csv.compare', '{}'::jsonb, encode(sha256(convert_to('csv.compare|{}', 'UTF8')), 'hex'), 'low'),
  (null, 'document-overview', 'Document overview',
   'Reads a text or Markdown document and reports its length, structure, headings and most frequent words.',
   'text.stats', '{}'::jsonb, encode(sha256(convert_to('text.stats|{}', 'UTF8')), 'hex'), 'low'),
  (null, 'json-inspector', 'JSON inspector',
   'Checks that a JSON file is valid and describes its structure, keys and value types.',
   'json.inspect', '{}'::jsonb, encode(sha256(convert_to('json.inspect|{}', 'UTF8')), 'hex'), 'low')
on conflict do nothing;
