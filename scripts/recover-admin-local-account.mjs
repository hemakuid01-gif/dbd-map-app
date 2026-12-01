import { createHash, randomBytes, scryptSync } from "node:crypto";
import mysql from "mysql2/promise";
import { assertDestructiveScriptAllowed } from "./destructive-script-guard.mjs";

const email = "admin.jepara@dinkes.go.id";
const password = process.env.LOCAL_ADMIN_INITIAL_PASSWORD;
const databaseUrl = process.env.DATABASE_URL;
assertDestructiveScriptAllowed({ databaseUrl });

if (!password || password.length < 6) {
  throw new Error("LOCAL_ADMIN_INITIAL_PASSWORD must be set and at least 6 characters long.");
}

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not available.");
}

const salt = randomBytes(16).toString("hex");
const key = scryptSync(password, salt, 64).toString("hex");
const passwordHash = `${salt}:${key}`;
const openId = `local_${email.replace(/[^a-z0-9]/g, "_")}`;

const connection = await mysql.createConnection(databaseUrl);
try {
  await connection.execute(
    `INSERT INTO users (openId, name, email, passwordHash, loginMethod, role, accountType, organizationRole, facilityKind, facilityId, isActive, isApproved, isPrimaryAdmin, createdAt, updatedAt, lastSignedIn)
     VALUES (?, ?, ?, ?, 'local', 'admin', 'dinkes_operator', 'dinkes_admin', NULL, NULL, TRUE, TRUE, TRUE, NOW(), NOW(), NOW())
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       email = VALUES(email),
       passwordHash = VALUES(passwordHash),
       loginMethod = 'local',
       role = 'admin',
       accountType = 'dinkes_operator',
       organizationRole = 'dinkes_admin',
       facilityKind = NULL,
       facilityId = NULL,
       isActive = TRUE,
       isApproved = TRUE,
       isPrimaryAdmin = TRUE,
       updatedAt = NOW()`,
    [openId, "Admin Dinkes Jepara", email, passwordHash]
  );

  console.log("Admin Dinkes local account recovered successfully.");
} finally {
  await connection.end();
}
