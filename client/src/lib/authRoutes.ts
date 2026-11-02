export const LOCAL_LOGIN_PATH = "/login";

export function getPostLoginPath(user: { role: "admin" | "user"; organizationRole?: "dinkes_admin" | "facility_admin" | "facility_staff" | null }) {
  if (user.organizationRole === "facility_admin" || user.organizationRole === "facility_staff") return "/facility";
  if (user.role === "admin" && user.organizationRole === "dinkes_admin") return "/admin";
  return "/map";
}
