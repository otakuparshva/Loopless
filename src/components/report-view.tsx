import type { CapabilityResult, ReportBlock } from "@/modules/agent-registry/capabilities/types";

const NUMERIC = /^[-+]?[\d,]+(\.\d+)?%?$|^n\/a/;

function Block({ block }: { block: ReportBlock }) {
  switch (block.type) {
    case "heading":
      return <h3>{block.text}</h3>;
    case "paragraph":
      return <p>{block.text}</p>;
    case "list":
      return (
        <ul>
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      );
    case "table":
      return (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {block.columns.map((column, index) => (
                  <th key={index} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className={cellIndex > 0 && NUMERIC.test(cell) ? "num" : undefined}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

/** Renders agent output as plain React elements. Content is escaped, never injected as HTML. */
export function ReportView({ result }: { result: CapabilityResult }) {
  const failed = result.checks.filter((check) => !check.passed);
  return (
    <div>
      <p>
        <strong>{result.summary}</strong>
      </p>
      {result.report.map((block, index) => (
        <Block key={index} block={block} />
      ))}
      <h3>Checks</h3>
      <ul>
        {result.checks.map((check, index) => (
          <li key={index}>
            <strong>{check.passed ? "Passed" : "Did not pass"}:</strong> {check.name}. <span className="muted">{check.detail}</span>
          </li>
        ))}
      </ul>
      {failed.length > 0 && (
        <div className="notice notice-warning" role="note">
          Loopless could not verify part of this result. Review the checks above before relying on it.
        </div>
      )}
      {result.warnings.length > 0 && (
        <>
          <h3>Warnings</h3>
          <ul>
            {result.warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
