function escapeCsvValue(value) {
  if (value === null || value === undefined) return '';
  const str = String(value).replace(/\r?\n/g, ' ');
  if (str.includes(';') || str.includes('"') || str.includes(',')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsvReport(headers, rows) {
  const bom = '\uFEFF';
  const headerLine = headers.map((h) => escapeCsvValue(h.label)).join(';');
  const dataLines = rows.map((row) =>
    headers.map((h) => escapeCsvValue(row[h.key])).join(';')
  );
  return bom + [headerLine, ...dataLines].join('\r\n');
}

module.exports = {
  buildCsvReport,
};
