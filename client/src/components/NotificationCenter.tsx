import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bell, X, Check } from "lucide-react";
import { toast } from "sonner";

interface Notification {
  id: number;
  alertId: number;
  regencyName: string;
  caseCount: number;
  threshold: number;
  message: string;
  severity: "low" | "medium" | "high" | "critical";
  isRead: boolean;
  createdAt: Date;
}

interface NotificationCenterProps {
  refreshTrigger?: number;
}

export default function NotificationCenter({ refreshTrigger = 0 }: NotificationCenterProps) {
  const { data: user } = trpc.auth.me.useQuery();
  const utils = trpc.useUtils();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const { data: recentNotifications } = trpc.alerts.getRecentNotifications.useQuery(
    undefined,
    {
      refetchInterval: 30000, // Poll every 30 seconds
      enabled: user?.role === "admin" && user.organizationRole === "dinkes_admin",
    }
  );

  const { data: unreadCount } = trpc.alerts.getUnreadCount.useQuery(
    undefined,
    {
      refetchInterval: 30000, // Poll every 30 seconds
      enabled: user?.role === "admin" && user.organizationRole === "dinkes_admin",
    }
  );

  const markAsReadMutation = trpc.alerts.markAsRead.useMutation({
    onSuccess: () => {
      // Refetch notifications
      utils.alerts.getRecentNotifications.invalidate();
      utils.alerts.getUnreadCount.invalidate();
    },
  });

  useEffect(() => {
    if (recentNotifications) {
      setNotifications(recentNotifications as Notification[]);
    }
  }, [recentNotifications]);

  // Invalidate on refresh trigger
  useEffect(() => {
    if (refreshTrigger > 0) {
      utils.alerts.getRecentNotifications.invalidate();
      utils.alerts.getUnreadCount.invalidate();
    }
  }, [refreshTrigger]);

  // Only show notifications for Admin Dinkes.
  if (!user || user.role !== "admin" || user.organizationRole !== "dinkes_admin") {
    return null;
  }

  const handleMarkAsRead = async (notificationId: number) => {
    try {
      await markAsReadMutation.mutateAsync(notificationId);
    } catch (error) {
      toast.error("Gagal menandai notifikasi sebagai dibaca");
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "low":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100";
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100";
      case "high":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-100";
      case "critical":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="relative">
      {/* Notification Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-muted-foreground hover:text-foreground transition-colors"
        title="Notifikasi"
      >
        <Bell className="w-5 h-5" />
        {unreadCount && unreadCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-background border border-border rounded-lg shadow-lg z-50">
          <Card className="border-0 shadow-none">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Notifikasi</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground">
                  Tidak ada notifikasi
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-4 hover:bg-muted transition-colors ${
                        !notification.isRead ? "bg-muted/50" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-foreground">
                              {notification.regencyName}
                            </span>
                            <span
                              className={`px-2 py-1 rounded text-xs font-medium ${getSeverityColor(
                                notification.severity
                              )}`}
                            >
                              {notification.severity}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground mb-1">
                            {notification.caseCount} kasus (threshold: {notification.threshold})
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(notification.createdAt).toLocaleString("id-ID")}
                          </p>
                        </div>
                        {!notification.isRead && (
                          <Button
                            onClick={() => handleMarkAsRead(notification.id)}
                            variant="ghost"
                            size="sm"
                            className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
