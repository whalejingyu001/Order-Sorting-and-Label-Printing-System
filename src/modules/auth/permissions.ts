export const ROLE_CODES = {
  ADMIN: "ADMIN",
  PICKER: "PICKER",
  OPERATOR: "OPERATOR"
} as const;

export const PERMISSIONS = {
  DASHBOARD_READ: "dashboard.read",
  UPLOADS_MANAGE: "uploads.manage",
  WAVES_READ: "waves.read",
  WAVES_MANAGE: "waves.manage",
  PICK_LIST_EXPORT: "pick-list.export",
  LABELS_EXPORT: "labels.export",
  SCAN_OPERATE: "scan.operate",
  EXCEPTIONS_MANAGE: "exceptions.manage",
  RULES_MANAGE: "rules.manage",
  TEMPLATES_MANAGE: "templates.manage",
  SETTINGS_MANAGE: "settings.manage",
  ACCOUNTS_MANAGE: "accounts.manage",
  DATA_RESET: "data.reset"
} as const;

export type RoleCode = (typeof ROLE_CODES)[keyof typeof ROLE_CODES];
export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const DEFAULT_PERMISSION_DEFINITIONS: Array<{
  code: PermissionCode;
  name: string;
  description: string;
}> = [
  { code: PERMISSIONS.DASHBOARD_READ, name: "查看 Dashboard", description: "查看首页业务概览和今日处理数据" },
  { code: PERMISSIONS.UPLOADS_MANAGE, name: "上传文件", description: "上传订单表和面单 PDF，触发导入解析" },
  { code: PERMISSIONS.WAVES_READ, name: "查看波次", description: "查看波次组列表、详情和进度" },
  { code: PERMISSIONS.WAVES_MANAGE, name: "管理波次", description: "创建、刷新或维护波次分组" },
  { code: PERMISSIONS.PICK_LIST_EXPORT, name: "导出拣货单", description: "导出波次组拣货单" },
  { code: PERMISSIONS.LABELS_EXPORT, name: "导出面单", description: "导出波次组已匹配面单" },
  { code: PERMISSIONS.SCAN_OPERATE, name: "扫描出单", description: "进入扫描打单页并执行打印出库" },
  { code: PERMISSIONS.EXCEPTIONS_MANAGE, name: "处理异常", description: "查看并人工处理异常订单" },
  { code: PERMISSIONS.RULES_MANAGE, name: "规则配置", description: "查看和修改分组规则" },
  { code: PERMISSIONS.TEMPLATES_MANAGE, name: "模板管理", description: "查看和维护面单模板" },
  { code: PERMISSIONS.SETTINGS_MANAGE, name: "系统设置", description: "查看系统设置、Hermes 状态和库存导入" },
  { code: PERMISSIONS.ACCOUNTS_MANAGE, name: "账号管理", description: "管理用户、角色和权限" },
  { code: PERMISSIONS.DATA_RESET, name: "清空数据", description: "清空波次或异常数据等高风险操作" }
];

export const DEFAULT_ROLE_DEFINITIONS: Array<{
  code: RoleCode;
  name: string;
  description: string;
  permissions: PermissionCode[];
}> = [
  {
    code: ROLE_CODES.ADMIN,
    name: "管理员",
    description: "可查看全部页面并执行全部系统操作。",
    permissions: Object.values(PERMISSIONS)
  },
  {
    code: ROLE_CODES.PICKER,
    name: "分拣员",
    description: "负责上传文件、创建波次和获取拣货单。",
    permissions: [
      PERMISSIONS.DASHBOARD_READ,
      PERMISSIONS.UPLOADS_MANAGE,
      PERMISSIONS.WAVES_READ,
      PERMISSIONS.WAVES_MANAGE,
      PERMISSIONS.PICK_LIST_EXPORT
    ]
  },
  {
    code: ROLE_CODES.OPERATOR,
    name: "操作员",
    description: "负责获取拣货单、扫描 SKU 和执行出单打印。",
    permissions: [
      PERMISSIONS.DASHBOARD_READ,
      PERMISSIONS.WAVES_READ,
      PERMISSIONS.PICK_LIST_EXPORT,
      PERMISSIONS.SCAN_OPERATE
    ]
  }
];

export const DEFAULT_SYSTEM_USERS: Array<{
  username: string;
  password: string;
  displayName: string;
  roleCode: RoleCode;
}> = [
  {
    username: "admin",
    password: "admin123",
    displayName: "系统管理员",
    roleCode: ROLE_CODES.ADMIN
  },
  {
    username: "picker",
    password: "picker123",
    displayName: "分拣员账号",
    roleCode: ROLE_CODES.PICKER
  },
  {
    username: "operator",
    password: "operator123",
    displayName: "操作员账号",
    roleCode: ROLE_CODES.OPERATOR
  }
];
