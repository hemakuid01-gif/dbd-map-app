export function buildIssueReportInput(pathname: string, error: Error | null) {
  const safePath = pathname.startsWith("/") ? pathname.slice(0, 180) : "/";
  const category = error?.name && /^[A-Za-z0-9 _-]{1,80}$/.test(error.name) ? error.name : "UI Error";
  return { page: safePath, category };
}
