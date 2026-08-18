export function buildIssueReportInput(pathname: string, error: Error | null, description?: string) {
  const safePath = pathname.startsWith("/") ? pathname.slice(0, 180) : "/";
  const category = error?.name && /^[A-Za-z0-9 _-]{1,80}$/.test(error.name) ? error.name : "UI Error";
  const normalizedDescription = description?.trim().replace(/\s+/g, " ").slice(0, 500);
  return normalizedDescription ? { page: safePath, category, description: normalizedDescription } : { page: safePath, category };
}
