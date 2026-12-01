import { eq, and, gt, desc } from "drizzle-orm";
import { alerts, notifications, dbdCases, regencies } from "../drizzle/schema";
import { getDb } from "./db";

/**
 * Get all active alerts
 */
export async function getActiveAlerts() {
  const db = await getDb();
  if (!db) return [];

  return db
    .select({
      id: alerts.id,
      regencyId: alerts.regencyId,
      regencyName: alerts.regencyName,
      thresholdCases: alerts.thresholdCases,
      isActive: alerts.isActive,
      lastTriggeredAt: alerts.lastTriggeredAt,
    })
    .from(alerts)
    .where(eq(alerts.isActive, true));
}

/**
 * Get alert by regency ID
 */
export async function getAlertByRegency(regencyId: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(alerts)
    .where(eq(alerts.regencyId, regencyId))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

/**
 * Create or update alert for a regency
 */
export async function upsertAlert(
  regencyId: number,
  regencyName: string,
  thresholdCases: number
) {
  const db = await getDb();
  if (!db) return null;

  try {
    const existing = await getAlertByRegency(regencyId);

    if (existing) {
      await db
        .update(alerts)
        .set({
          thresholdCases,
          updatedAt: new Date(),
        })
        .where(eq(alerts.id, existing.id));
      return existing;
    } else {
      const result = await db.insert(alerts).values({
        regencyId,
        regencyName,
        thresholdCases,
        isActive: true,
      });
      return result;
    }
  } catch (error) {
    console.error("[Database] Failed to upsert alert:", error);
    throw error;
  }
}

/**
 * Check if alert should be triggered for a regency
 */
export async function checkAlertTrigger(regencyId: number) {
  const db = await getDb();
  if (!db) return null;

  try {
    // Get the alert configuration
    const alert = await getAlertByRegency(regencyId);
    if (!alert || !alert.isActive) return null;

    // Count recent cases (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentCases = await db
      .select()
      .from(dbdCases)
      .where(
        and(
          eq(dbdCases.regencyId, regencyId),
          gt(dbdCases.reportDate, sevenDaysAgo)
        )
      );

    const totalCases = recentCases.reduce(
      (sum, c) => sum + (c.casesCount || 0),
      0
    );

    // Check if threshold is exceeded
    if (totalCases > alert.thresholdCases) {
      return {
        triggered: true,
        caseCount: totalCases,
        threshold: alert.thresholdCases,
        alert,
      };
    }

    return {
      triggered: false,
      caseCount: totalCases,
      threshold: alert.thresholdCases,
      alert,
    };
  } catch (error) {
    console.error("[Database] Failed to check alert trigger:", error);
    return null;
  }
}

/**
 * Create a notification
 */
export async function createNotification(
  alertId: number,
  regencyName: string,
  caseCount: number,
  threshold: number,
  severity: "low" | "medium" | "high" | "critical" = "medium"
) {
  const db = await getDb();
  if (!db) return null;

  try {
    const message = `Alert: ${regencyName} has ${caseCount} cases (threshold: ${threshold})`;

    const result = await db.insert(notifications).values({
      alertId,
      regencyName,
      caseCount,
      threshold,
      message,
      severity,
      isRead: false,
    });

    return result;
  } catch (error) {
    console.error("[Database] Failed to create notification:", error);
    throw error;
  }
}

/**
 * Get recent notifications (last 24 hours, unread first)
 */
export async function getRecentNotifications(limit = 20) {
  const db = await getDb();
  if (!db) return [];

  try {
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    return db
      .select({
        id: notifications.id,
        alertId: notifications.alertId,
        regencyName: notifications.regencyName,
        caseCount: notifications.caseCount,
        threshold: notifications.threshold,
        severity: notifications.severity,
        isRead: notifications.isRead,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(gt(notifications.createdAt, oneDayAgo))
      .orderBy(
        desc(notifications.isRead), // unread first
        desc(notifications.createdAt) // then by date
      )
      .limit(limit);
  } catch (error) {
    console.error("[Database] Failed to get notifications:", error);
    return [];
  }
}

/**
 * Mark notification as read
 */
export async function markNotificationAsRead(notificationId: number) {
  const db = await getDb();
  if (!db) return null;

  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, notificationId));

    return true;
  } catch (error) {
    console.error("[Database] Failed to mark notification as read:", error);
    return false;
  }
}

/**
 * Get unread notification count
 */
export async function getUnreadNotificationCount() {
  const db = await getDb();
  if (!db) return 0;

  try {
    const result = await db
      .select()
      .from(notifications)
      .where(eq(notifications.isRead, false));

    return result.length;
  } catch (error) {
    console.error("[Database] Failed to get unread count:", error);
    return 0;
  }
}

/**
 * Update alert last triggered time
 */
export async function updateAlertLastTriggered(alertId: number) {
  const db = await getDb();
  if (!db) return null;

  try {
    await db
      .update(alerts)
      .set({ lastTriggeredAt: new Date() })
      .where(eq(alerts.id, alertId));

    return true;
  } catch (error) {
    console.error("[Database] Failed to update alert:", error);
    return false;
  }
}
