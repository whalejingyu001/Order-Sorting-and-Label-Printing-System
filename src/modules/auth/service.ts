import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_PERMISSION_DEFINITIONS,
  DEFAULT_ROLE_DEFINITIONS,
  DEFAULT_SYSTEM_USERS,
  type PermissionCode,
  type RoleCode
} from "./permissions";
import { hashPassword, verifyPassword } from "./password";

const SESSION_COOKIE_NAME = "wms_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 12;
let accessControlBootstrapPromise: Promise<void> | null = null;

export type CurrentUserContext = {
  id: string;
  username: string;
  displayName: string;
  roles: RoleCode[];
  permissions: PermissionCode[];
};

export async function ensureAccessControlBootstrap() {
  if (accessControlBootstrapPromise) {
    return accessControlBootstrapPromise;
  }

  accessControlBootstrapPromise = ensureAccessControlBootstrapInternal().catch((error) => {
    accessControlBootstrapPromise = null;
    throw error;
  });

  return accessControlBootstrapPromise;
}

async function ensureAccessControlBootstrapInternal() {
  await ensureAuthTables();

  for (const permission of DEFAULT_PERMISSION_DEFINITIONS) {
    await prisma.permission.upsert({
      where: { code: permission.code },
      update: {
        name: permission.name,
        description: permission.description
      },
      create: permission
    });
  }

  for (const role of DEFAULT_ROLE_DEFINITIONS) {
    const roleRecord = await prisma.role.upsert({
      where: { code: role.code },
      update: {
        name: role.name,
        description: role.description,
        isSystem: true
      },
      create: {
        code: role.code,
        name: role.name,
        description: role.description,
        isSystem: true
      }
    });

    for (const permissionCode of role.permissions) {
      const permissionRecord = await prisma.permission.findUniqueOrThrow({
        where: { code: permissionCode }
      });

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: roleRecord.id,
            permissionId: permissionRecord.id
          }
        },
        update: {},
        create: {
          roleId: roleRecord.id,
          permissionId: permissionRecord.id
        }
      });
    }
  }

  for (const systemUser of DEFAULT_SYSTEM_USERS) {
    const createdPasswordHash = hashPassword(systemUser.password);
    const userRecord = await prisma.user.upsert({
      where: { username: systemUser.username },
      update: {
        displayName: systemUser.displayName,
        status: "ACTIVE"
      },
      create: {
        username: systemUser.username,
        passwordHash: createdPasswordHash,
        displayName: systemUser.displayName,
        status: "ACTIVE"
      }
    });

    const roleRecord = await prisma.role.findUniqueOrThrow({
      where: { code: systemUser.roleCode }
    });

    await prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId: userRecord.id,
          roleId: roleRecord.id
        }
      },
      update: {},
      create: {
        userId: userRecord.id,
        roleId: roleRecord.id
      }
    });
  }
}

export async function getCurrentUserContext(): Promise<CurrentUserContext | null> {
  await ensureAccessControlBootstrap();
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return null;
  }

  const sessionRecord = await prisma.userSession.findUnique({
    where: { token: sessionToken },
    include: {
      user: {
        include: {
          roles: {
            include: {
              role: {
                include: {
                  permissions: {
                    include: {
                      permission: true
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  });

  if (!sessionRecord || sessionRecord.expiresAt <= new Date() || sessionRecord.user.status !== "ACTIVE") {
    if (sessionRecord) {
      await prisma.userSession.delete({
        where: { id: sessionRecord.id }
      });
    }
    cookieStore.delete(SESSION_COOKIE_NAME);
    return null;
  }

  const roles = sessionRecord.user.roles.map((entry) => entry.role.code as RoleCode);
  const permissions = [...new Set(
    sessionRecord.user.roles.flatMap((entry) =>
      entry.role.permissions.map((permissionEntry) => permissionEntry.permission.code as PermissionCode)
    )
  )];

  return {
    id: sessionRecord.user.id,
    username: sessionRecord.user.username,
    displayName: sessionRecord.user.displayName,
    roles,
    permissions
  };
}

export function hasPermission(
  user: Pick<CurrentUserContext, "permissions"> | null | undefined,
  permission: PermissionCode
) {
  if (!user) {
    return false;
  }

  return user.permissions.includes(permission);
}

export async function requirePagePermission(permission: PermissionCode, nextPath: string) {
  const currentUser = await getCurrentUserContext();

  if (!currentUser) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (!hasPermission(currentUser, permission)) {
    redirect("/");
  }

  return currentUser;
}

export async function assertActionPermission(permission: PermissionCode) {
  const currentUser = await getCurrentUserContext();

  if (!currentUser) {
    throw new Error("请先登录后再执行该操作。");
  }

  if (!hasPermission(currentUser, permission)) {
    throw new Error("当前账号没有执行该操作的权限。");
  }

  return currentUser;
}

export async function loginWithPassword(input: {
  username: string;
  password: string;
}) {
  await ensureAccessControlBootstrap();

  const userRecord = await prisma.user.findUnique({
    where: { username: input.username.trim() }
  });

  if (!userRecord || userRecord.status !== "ACTIVE" || !verifyPassword(input.password, userRecord.passwordHash)) {
    return {
      success: false,
      message: "账号或密码不正确。"
    };
  }

  const sessionToken = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.userSession.create({
    data: {
      userId: userRecord.id,
      token: sessionToken,
      expiresAt
    }
  });

  await prisma.user.update({
    where: { id: userRecord.id },
    data: {
      lastLoginAt: new Date()
    }
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt
  });

  return {
    success: true,
    message: "登录成功。"
  };
}

export async function logoutCurrentUser() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (sessionToken) {
    await prisma.userSession.deleteMany({
      where: { token: sessionToken }
    });
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}

async function ensureAuthTables() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "username" TEXT NOT NULL UNIQUE,
      "passwordHash" TEXT NOT NULL,
      "displayName" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'ACTIVE',
      "lastLoginAt" DATETIME,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "UserSession" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "userId" TEXT NOT NULL,
      "token" TEXT NOT NULL UNIQUE,
      "expiresAt" DATETIME NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Role" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "code" TEXT NOT NULL UNIQUE,
      "name" TEXT NOT NULL,
      "description" TEXT,
      "isSystem" BOOLEAN NOT NULL DEFAULT 1,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Permission" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "code" TEXT NOT NULL UNIQUE,
      "name" TEXT NOT NULL,
      "description" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "UserRole" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "userId" TEXT NOT NULL,
      "roleId" TEXT NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY ("roleId") REFERENCES "Role" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `);
  await prisma.$executeRawUnsafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS "UserRole_userId_roleId_key" ON "UserRole" ("userId", "roleId")`
  );

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "RolePermission" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "roleId" TEXT NOT NULL,
      "permissionId" TEXT NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY ("roleId") REFERENCES "Role" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY ("permissionId") REFERENCES "Permission" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `);
  await prisma.$executeRawUnsafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS "RolePermission_roleId_permissionId_key" ON "RolePermission" ("roleId", "permissionId")`
  );
}
