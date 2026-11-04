import { useAuth } from "@/_core/hooks/useAuth";
import ProfileAvatar from "./admin/ProfileAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { LOCAL_LOGIN_PATH } from "@/lib/authRoutes";
import { useIsMobile } from "@/hooks/useMobile";
import { trpc } from "@/lib/trpc";
import { ChevronDown, FilePlus2, History, House, LayoutDashboard, LogOut, PanelLeft, Settings, ShieldCheck, Users, UsersRound } from "lucide-react";
import NotificationCenter from "./NotificationCenter";
import AdminBreadcrumb from "./admin/AdminBreadcrumb";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from './DashboardLayoutSkeleton';
import { Button } from "./ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";
import { toast } from "sonner";

const menuItems = [
  { icon: House, label: "Beranda", path: "/", adminOnly: false },
  { icon: LayoutDashboard, label: "Dashboard", path: "/admin", adminOnly: true },
  { icon: FilePlus2, label: "Report New Case", path: "/admin/report", adminOnly: true },
  { icon: ShieldCheck, label: "Account Approvals", path: "/admin/approvals", adminOnly: true },
  { icon: Users, label: "User Management", path: "/admin/users", adminOnly: true, primaryAdminOnly: true },
  { icon: History, label: "Activity History", path: "/admin/activity", adminOnly: true },
  { icon: LayoutDashboard, label: "Portal Fasilitas", path: "/facility", facilityOnly: true },
  { icon: FilePlus2, label: "Catat Pasien DBD", path: "/facility/report", facilityOnly: true },
  { icon: UsersRound, label: "Kelola Petugas", path: "/facility/staff", facilityAdminOnly: true },
];

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 280;
const MIN_WIDTH = 200;
const MAX_WIDTH = 480;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const { loading, user } = useAuth({ redirectOnUnauthenticated: true, redirectPath: LOCAL_LOGIN_PATH });

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (loading) {
    return <DashboardLayoutSkeleton />
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-8 p-8 max-w-md w-full">
          <div className="flex flex-col items-center gap-6">
            <h1 className="text-2xl font-semibold tracking-tight text-center">
              Sign in to continue
            </h1>
            <p className="text-sm text-muted-foreground text-center max-w-sm">
              Access to this dashboard requires authentication. Continue to launch the login flow.
            </p>
          </div>
          <Button
            onClick={() => {
              window.location.href = LOCAL_LOGIN_PATH;
            }}
            size="lg"
            className="w-full shadow-lg hover:shadow-xl transition-all"
          >
            Sign in
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": `${sidebarWidth}px`,
        } as CSSProperties
      }
    >
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

type DashboardLayoutContentProps = {
  children: React.ReactNode;
  setSidebarWidth: (width: number) => void;
};

type ProfileMenuContentProps = {
  name?: string | null;
  email?: string | null;
  onOpenSettings: () => void;
  onLogout: () => void;
};

function ProfileMenuContent({ name, email, onOpenSettings, onLogout }: ProfileMenuContentProps) {
  return (
    <>
      <DropdownMenuLabel className="px-2 py-2 font-normal">
        <p className="truncate text-sm font-medium">{name || "Pengguna"}</p>
        <p className="truncate text-xs text-muted-foreground">{email || "-"}</p>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={onOpenSettings} className="cursor-pointer">
        <Settings className="mr-2 h-4 w-4" />
        <span>Profil & keamanan</span>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={onLogout} className="cursor-pointer text-destructive focus:text-destructive">
        <LogOut className="mr-2 h-4 w-4" />
        <span>Keluar</span>
      </DropdownMenuItem>
    </>
  );
}

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: DashboardLayoutContentProps) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const knownPendingApprovalIds = useRef<Set<number> | null>(null);
  const knownPendingStaffIds = useRef<Set<number> | null>(null);
  const pendingApprovalsQuery = trpc.auth.getPendingUsers.useQuery(undefined, {
    enabled: user?.role === "admin" && user.organizationRole === "dinkes_admin",
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
  const pendingApprovals = pendingApprovalsQuery.data?.length ?? 0;
  const pendingStaffQuery = trpc.auth.pendingFacilityStaff.useQuery(undefined, {
    enabled: user?.organizationRole === "facility_admin",
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
  const pendingStaff = pendingStaffQuery.data?.length ?? 0;

  useEffect(() => {
    const currentPending = pendingApprovalsQuery.data;
    if (!currentPending) return;

    const currentIds = new Set(currentPending.map((account) => account.id));
    if (knownPendingApprovalIds.current) {
      const newAccounts = currentPending.filter((account) => !knownPendingApprovalIds.current?.has(account.id));
      if (newAccounts.length > 0) {
        toast.info(
          newAccounts.length === 1
            ? `Pendaftaran baru dari ${newAccounts[0]?.name || "fasilitas kesehatan"}`
            : `${newAccounts.length} pendaftaran akun baru memerlukan persetujuan`,
          { description: "Tinjau melalui Account Approvals." }
        );
      }
    }
    knownPendingApprovalIds.current = currentIds;
  }, [pendingApprovalsQuery.data]);
  useEffect(() => {
    const currentPending = pendingStaffQuery.data;
    if (!currentPending) return;
    const currentIds = new Set(currentPending.map((account) => account.id));
    if (knownPendingStaffIds.current) {
      const newAccounts = currentPending.filter((account) => !knownPendingStaffIds.current?.has(account.id));
      if (newAccounts.length > 0) {
        toast.info(newAccounts.length === 1 ? `Pendaftaran petugas baru dari ${newAccounts[0]?.name || "fasilitas Anda"}` : `${newAccounts.length} pendaftaran petugas memerlukan persetujuan`, { description: "Tinjau melalui Kelola Petugas." });
      }
    }
    knownPendingStaffIds.current = currentIds;
  }, [pendingStaffQuery.data]);
  const visibleMenuItems = menuItems.filter((item) => {
    if (item.primaryAdminOnly) return user?.role === "admin" && user.organizationRole === "dinkes_admin" && user.isPrimaryAdmin;
    if (item.adminOnly) return user?.role === "admin" && user.organizationRole === "dinkes_admin";
    if (item.facilityOnly) return user?.organizationRole === "facility_admin" || user?.organizationRole === "facility_staff";
    if (item.facilityAdminOnly) return user?.organizationRole === "facility_admin";
    return true;
  });
  const activeMenuItem = visibleMenuItems.find(item => item.path === location);
  const isMobile = useIsMobile();
  const openAccountSettings = () => setLocation("/account");
  const requestLogout = () => setIsLogoutDialogOpen(true);
  const confirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal keluar dari akun. Coba lagi.");
      setIsLoggingOut(false);
    }
  };

  useEffect(() => {
    if (isCollapsed) {
      setIsResizing(false);
    }
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const sidebarLeft = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - sidebarLeft;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        <Sidebar
          collapsible="icon"
          className="border-r-0"
          disableTransition={isResizing}
        >
          <SidebarHeader className="h-16 justify-center">
            <div className="flex items-center gap-3 px-2 transition-all w-full">
              <button
                onClick={toggleSidebar}
                className="h-8 w-8 flex items-center justify-center hover:bg-accent rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
                aria-label="Toggle navigation"
              >
                <PanelLeft className="h-4 w-4 text-muted-foreground" />
              </button>
              {!isCollapsed ? (
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold tracking-tight truncate">
                    Navigation
                  </span>
                </div>
              ) : null}
            </div>
          </SidebarHeader>

          <SidebarContent className="gap-0">
            <SidebarMenu className="px-2 py-1">
              {visibleMenuItems.map(item => {
                const isActive = location === item.path;
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => setLocation(item.path)}
                      tooltip={item.label}
                      className={`h-10 transition-all font-normal`}
                    >
                      <item.icon
                        className={`h-4 w-4 ${isActive ? "text-primary" : ""}`}
                      />
                      <span>{item.label}</span>
                      {item.path === "/admin/approvals" && pendingApprovals > 0 ? (
                        <span
                          aria-label={`${pendingApprovals} akun menunggu persetujuan`}
                          className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold leading-none text-white shadow-sm group-data-[collapsible=icon]:absolute group-data-[collapsible=icon]:right-1 group-data-[collapsible=icon]:top-1"
                        >
                          {pendingApprovals > 99 ? "99+" : pendingApprovals}
                        </span>
                      ) : null}
                      {item.path === "/facility/staff" && pendingStaff > 0 ? (
                        <span
                          aria-label={`${pendingStaff} petugas menunggu persetujuan`}
                          className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold leading-none text-white shadow-sm group-data-[collapsible=icon]:absolute group-data-[collapsible=icon]:right-1 group-data-[collapsible=icon]:top-1"
                        >
                          {pendingStaff > 99 ? "99+" : pendingStaff}
                        </span>
                      ) : null}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarContent>

          <SidebarFooter className="p-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-lg px-1 py-1 hover:bg-accent/50 transition-colors w-full text-left group-data-[collapsible=icon]:justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <ProfileAvatar name={user?.name} photoUrl={user?.profilePhotoUrl} preset={user?.avatarPreset} className="h-9 w-9 shrink-0" />
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-medium truncate leading-none">
                      {user?.name || "-"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-1.5">
                      {user?.email || "-"}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <ProfileMenuContent name={user?.name} email={user?.email} onOpenSettings={openAccountSettings} onLogout={requestLogout} />
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>
        <div
          className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/20 transition-colors ${isCollapsed ? "hidden" : ""}`}
          onMouseDown={() => {
            if (isCollapsed) return;
            setIsResizing(true);
          }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset>
        {isMobile && (
          <div className="flex border-b h-14 items-center justify-between bg-background/95 px-2 backdrop-blur supports-[backdrop-filter]:backdrop-blur sticky top-0 z-40">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="h-9 w-9 rounded-lg bg-background" />
              <div className="flex items-center gap-3">
                <div className="flex flex-col gap-1">
                  <span className="tracking-tight text-foreground">
                    {activeMenuItem?.label ?? "Menu"}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setLocation("/")} aria-label="Kembali ke Beranda">
                <House className="h-4 w-4" /><span className="hidden sm:inline">Beranda</span>
              </Button>
              <NotificationCenter />
              <HeaderProfileMenu name={user?.name} email={user?.email} profilePhotoUrl={user?.profilePhotoUrl} avatarPreset={user?.avatarPreset} compact onOpenSettings={openAccountSettings} onLogout={requestLogout} />
            </div>
          </div>
        )}
        {!isMobile && (
          <div className="flex border-b h-14 items-center justify-end gap-2 bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:backdrop-blur sticky top-0 z-40">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setLocation("/")} aria-label="Kembali ke Beranda">
              <House className="h-4 w-4" /><span>Beranda</span>
            </Button>
            <NotificationCenter />
            <HeaderProfileMenu name={user?.name} email={user?.email} profilePhotoUrl={user?.profilePhotoUrl} avatarPreset={user?.avatarPreset} onOpenSettings={openAccountSettings} onLogout={requestLogout} />
          </div>
        )}
        <main className="flex-1 space-y-3 p-4">
          <AdminBreadcrumb />
          {children}
        </main>
      </SidebarInset>
      <AlertDialog open={isLogoutDialogOpen} onOpenChange={setIsLogoutDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Keluar dari akun?</AlertDialogTitle>
          <AlertDialogDescription>Anda akan keluar dari sesi akun ini pada perangkat ini. Pastikan pekerjaan penting sudah tersimpan.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoggingOut}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={isLoggingOut}
              onClick={(event) => {
                event.preventDefault();
                void confirmLogout();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isLoggingOut ? "Mengeluarkan..." : "Ya, keluar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function HeaderProfileMenu({
  name,
  email,
  profilePhotoUrl,
  avatarPreset,
  compact = false,
  onOpenSettings,
  onLogout,
}: ProfileMenuContentProps & { profilePhotoUrl?: string | null; avatarPreset?: string | null; compact?: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-1.5 pr-2 transition-colors hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Buka menu profil"
        >
          <ProfileAvatar name={name} photoUrl={profilePhotoUrl} preset={avatarPreset} className="h-6 w-6" />
          {!compact ? <span className="max-w-28 truncate text-sm font-medium">{name || "Admin"}</span> : null}
          {!compact ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" /> : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <ProfileMenuContent name={name} email={email} onOpenSettings={onOpenSettings} onLogout={onLogout} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
