import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('开始种子数据...');

  const superAdminTenant = await prisma.tenant.upsert({
    where: { id: 'super-admin-tenant' },
    update: {},
    create: {
      id: 'super-admin-tenant',
      name: '超级管理员租户',
      status: 'active',
    },
  });

  const hashedPassword = await bcrypt.hash('123456', 10);

  const superAdmin = await prisma.user.upsert({
    where: {
      tenantId_username: {
        tenantId: superAdminTenant.id,
        username: 'superadmin',
      },
    },
    update: {},
    create: {
      id: 'super-admin-user',
      tenantId: superAdminTenant.id,
      username: 'superadmin',
      email: 'superadmin@example.com',
      password: hashedPassword,
      name: '超级管理员',
      isSuperAdmin: true,
      status: 'active',
    },
  });

  const demoTenant = await prisma.tenant.upsert({
    where: { id: 'demo-tenant-1' },
    update: {},
    create: {
      id: 'demo-tenant-1',
      name: '演示企业',
      status: 'active',
    },
  });

  const demoAdmin = await prisma.user.upsert({
    where: {
      tenantId_username: {
        tenantId: demoTenant.id,
        username: 'admin',
      },
    },
    update: {},
    create: {
      id: 'demo-admin-user',
      tenantId: demoTenant.id,
      username: 'admin',
      email: 'admin@demo.com',
      password: hashedPassword,
      name: '租户管理员',
      status: 'active',
    },
  });

  const techDept = await prisma.department.upsert({
    where: { id: 'dept-tech' },
    update: {},
    create: {
      id: 'dept-tech',
      tenantId: demoTenant.id,
      name: '技术部',
    },
  });

  const frontendDept = await prisma.department.upsert({
    where: { id: 'dept-frontend' },
    update: {},
    create: {
      id: 'dept-frontend',
      tenantId: demoTenant.id,
      name: '前端组',
      parentId: techDept.id,
    },
  });

  const backendDept = await prisma.department.upsert({
    where: { id: 'dept-backend' },
    update: {},
    create: {
      id: 'dept-backend',
      tenantId: demoTenant.id,
      name: '后端组',
      parentId: techDept.id,
    },
  });

  const hrDept = await prisma.department.upsert({
    where: { id: 'dept-hr' },
    update: {},
    create: {
      id: 'dept-hr',
      tenantId: demoTenant.id,
      name: '人事部',
    },
  });

  const adminRole = await prisma.role.upsert({
    where: {
      tenantId_name: {
        tenantId: demoTenant.id,
        name: '租户管理员',
      },
    },
    update: {},
    create: {
      id: 'role-admin',
      tenantId: demoTenant.id,
      name: '租户管理员',
      description: '租户管理员，拥有全部权限',
      isSystem: true,
    },
  });

  const managerRole = await prisma.role.upsert({
    where: {
      tenantId_name: {
        tenantId: demoTenant.id,
        name: '部门主管',
      },
    },
    update: {},
    create: {
      id: 'role-manager',
      tenantId: demoTenant.id,
      name: '部门主管',
      description: '部门主管角色',
    },
  });

  const staffRole = await prisma.role.upsert({
    where: {
      tenantId_name: {
        tenantId: demoTenant.id,
        name: '普通员工',
      },
    },
    update: {},
    create: {
      id: 'role-staff',
      tenantId: demoTenant.id,
      name: '普通员工',
      description: '普通员工角色',
    },
  });

  const defaultPermissions = [
    { code: 'tenant:manage', name: '租户管理', type: 'menu', module: 'system' },
    { code: 'tenant:view', name: '查看租户', type: 'api', module: 'system' },
    { code: 'user:manage', name: '用户管理', type: 'menu', module: 'system' },
    { code: 'user:view', name: '查看用户', type: 'api', module: 'system' },
    { code: 'user:create', name: '创建用户', type: 'api', module: 'system' },
    { code: 'user:update', name: '编辑用户', type: 'api', module: 'system' },
    { code: 'user:delete', name: '删除用户', type: 'api', module: 'system' },
    { code: 'department:manage', name: '部门管理', type: 'menu', module: 'system' },
    { code: 'department:view', name: '查看部门', type: 'api', module: 'system' },
    { code: 'role:manage', name: '角色管理', type: 'menu', module: 'system' },
    { code: 'role:view', name: '查看角色', type: 'api', module: 'system' },
    { code: 'role:create', name: '创建角色', type: 'api', module: 'system' },
    { code: 'role:update', name: '编辑角色', type: 'api', module: 'system' },
    { code: 'role:delete', name: '删除角色', type: 'api', module: 'system' },
    { code: 'permission:view', name: '查看权限', type: 'api', module: 'system' },
    { code: 'approval:flow:manage', name: '审批流管理', type: 'menu', module: 'approval' },
    { code: 'approval:flow:view', name: '查看审批流', type: 'api', module: 'approval' },
    { code: 'approval:flow:create', name: '创建审批流', type: 'api', module: 'approval' },
    { code: 'approval:flow:update', name: '编辑审批流', type: 'api', module: 'approval' },
    { code: 'approval:flow:delete', name: '删除审批流', type: 'api', module: 'approval' },
    { code: 'approval:apply', name: '提交申请', type: 'api', module: 'approval' },
    { code: 'approval:approve', name: '审批操作', type: 'api', module: 'approval' },
    { code: 'approval:my:apply', name: '我的申请', type: 'menu', module: 'approval' },
    { code: 'approval:my:todo', name: '待我审批', type: 'menu', module: 'approval' },
    { code: 'audit:view', name: '查看审计日志', type: 'menu', module: 'audit' },
  ];

  for (const perm of defaultPermissions) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { name: perm.name, type: perm.type, module: perm.module },
      create: perm,
    });
  }

  const allPermissions = await prisma.permission.findMany();
  
  for (const perm of allPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: adminRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: {
        roleId: adminRole.id,
        permissionId: perm.id,
      },
    });
  }

  const staffPermCodes = ['approval:apply', 'approval:my:apply'];
  for (const code of staffPermCodes) {
    const perm = allPermissions.find(p => p.code === code);
    if (perm) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: staffRole.id,
            permissionId: perm.id,
          },
        },
        update: {},
        create: {
          roleId: staffRole.id,
          permissionId: perm.id,
        },
      });
    }
  }

  const managerPermCodes = ['approval:approve', 'approval:my:todo', 'approval:my:apply', 'approval:apply'];
  for (const code of managerPermCodes) {
    const perm = allPermissions.find(p => p.code === code);
    if (perm) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: managerRole.id,
            permissionId: perm.id,
          },
        },
        update: {},
        create: {
          roleId: managerRole.id,
          permissionId: perm.id,
        },
      });
    }
  }

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: demoAdmin.id,
        roleId: adminRole.id,
      },
    },
    update: {},
    create: {
      userId: demoAdmin.id,
      roleId: adminRole.id,
      tenantId: demoTenant.id,
    },
  });

  const techManager = await prisma.user.upsert({
    where: {
      tenantId_username: {
        tenantId: demoTenant.id,
        username: 'techmanager',
      },
    },
    update: {},
    create: {
      id: 'user-tech-manager',
      tenantId: demoTenant.id,
      username: 'techmanager',
      email: 'techmanager@demo.com',
      password: hashedPassword,
      name: '技术部经理',
      status: 'active',
    },
  });

  await prisma.userDepartment.upsert({
    where: {
      userId_departmentId: {
        userId: techManager.id,
        departmentId: techDept.id,
      },
    },
    update: { isPrimary: true },
    create: {
      userId: techManager.id,
      departmentId: techDept.id,
      tenantId: demoTenant.id,
      isPrimary: true,
    },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: techManager.id,
        roleId: managerRole.id,
      },
    },
    update: {},
    create: {
      userId: techManager.id,
      roleId: managerRole.id,
      tenantId: demoTenant.id,
    },
  });

  await prisma.department.update({
    where: { id: techDept.id },
    data: { managerId: techManager.id },
  });

  await prisma.department.update({
    where: { id: frontendDept.id },
    data: { managerId: techManager.id },
  });

  const frontendDev = await prisma.user.upsert({
    where: {
      tenantId_username: {
        tenantId: demoTenant.id,
        username: 'frontenddev',
      },
    },
    update: {},
    create: {
      id: 'user-frontend-dev',
      tenantId: demoTenant.id,
      username: 'frontenddev',
      email: 'frontend@demo.com',
      password: hashedPassword,
      name: '前端开发工程师',
      status: 'active',
    },
  });

  await prisma.userDepartment.upsert({
    where: {
      userId_departmentId: {
        userId: frontendDev.id,
        departmentId: frontendDept.id,
      },
    },
    update: { isPrimary: true },
    create: {
      userId: frontendDev.id,
      departmentId: frontendDept.id,
      tenantId: demoTenant.id,
      isPrimary: true,
    },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: frontendDev.id,
        roleId: staffRole.id,
      },
    },
    update: {},
    create: {
      userId: frontendDev.id,
      roleId: staffRole.id,
      tenantId: demoTenant.id,
    },
  });

  const leaveApprovalFlow = await prisma.approvalFlow.upsert({
    where: {
      tenantId_code: {
        tenantId: demoTenant.id,
        code: 'leave_approval',
      },
    },
    update: {},
    create: {
      id: 'flow-leave',
      tenantId: demoTenant.id,
      name: '请假审批',
      code: 'leave_approval',
      description: '员工请假审批流程',
      status: 'active',
      version: 1,
      createdBy: demoAdmin.id,
    },
  });

  await prisma.approvalFlowNode.createMany({
    data: [
      {
        id: 'node-leave-1',
        flowId: leaveApprovalFlow.id,
        name: '部门主管审批',
        nodeOrder: 1,
        nodeType: 'approve',
        approverType: 'applicant_department_manager',
      },
      {
        id: 'node-leave-2',
        flowId: leaveApprovalFlow.id,
        name: '人事确认',
        nodeOrder: 2,
        nodeType: 'approve',
        approverType: 'role',
        approverRoleId: adminRole.id,
      },
    ],
    skipDuplicates: true,
  });

  console.log('种子数据完成!');
  console.log('超级管理员: superadmin / 123456');
  console.log('租户管理员: admin / 123456 (租户: 演示企业)');
  console.log('部门主管: techmanager / 123456');
  console.log('普通员工: frontenddev / 123456');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
