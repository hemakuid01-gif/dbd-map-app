function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;" })[character] ?? character);
}

export function getRegionCaseLabel(count: number) {
  if (count === 0) return "Belum ada pasien DBD tercatat";
  return `${count} pasien DBD tercatat`;
}

export function buildRegionTooltipContent(regionName: string, count: number) {
  return `<div style="min-width:180px;padding:8px 4px;font-family:system-ui,sans-serif"><strong style="display:block;color:#0f172a;font-size:14px">${escapeHtml(regionName)}</strong><span style="display:block;margin-top:4px;color:#0f766e;font-size:13px">${getRegionCaseLabel(count)}</span></div>`;
}
