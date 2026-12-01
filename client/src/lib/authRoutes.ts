export const LOCAL_LOGIN_PATH = "/login";

export function getPostLoginPath(_user: { role: "admin" | "user"; organizationRole?: "dinkes_admin" | "facility_admin" | "facility_staff" | null }) {
  return "/";
}
