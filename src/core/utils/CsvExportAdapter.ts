const UTF8_BOM = "\uFEFF";

function escapeCsvCell(raw: string): string {
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replaceAll('"', '""');
  return `"${escaped}"`;
}

export function formatCsvWithBom(
  headers: readonly string[],
  rows: readonly (readonly (string | number | boolean | null | undefined)[])[],
): string {
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(",");
  const dataLines = rows.map((row) =>
    row
      .map((cell) =>
        escapeCsvCell(cell === null || cell === undefined ? "" : String(cell)),
      )
      .join(","),
  );
  return `${UTF8_BOM}${[headerLine, ...dataLines].join("\r\n")}\r\n`;
}
