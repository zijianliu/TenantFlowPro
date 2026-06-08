import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../common/prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async login(username: string, password: string, tenantId?: string) {
    let user;
    
    if (tenantId) {
      user = await this.prisma.user.findUnique({
        where: {
          tenantId_username: { tenantId, username },
        },
        include: { tenant: true },
      });
    } else {
      const users = await this.prisma.user.findMany({
        where: { username },
        include: { tenant: true },
      });
      
      if (users.length === 0) {
        throw new UnauthorizedException('用户名或密码错误');
      }
      
      if (users.length > 1) {
        throw new BadRequestException('请指定租户');
      }
      
      user = users[0];
    }

    if (!user) {
      throw new UnauthorizedException('用户名或密码错误');
    }

    if (user.status !== 'active') {
      throw new UnauthorizedException('账号已被禁用');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('用户名或密码错误');
    }

    const payload = {
      userId: user.id,
      tenantId: user.tenantId,
      username: user.username,
      name: user.name,
      isSuperAdmin: user.isSuperAdmin,
    };

    const token = this.jwtService.sign(payload);

    return {
      accessToken: token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        tenantId: user.tenantId,
        tenantName: user.tenant.name,
        isSuperAdmin: user.isSuperAdmin,
      },
    };
  }

  async getCurrentUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { tenant: true },
    });

    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }

    return {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      tenantId: user.tenantId,
      tenantName: user.tenant.name,
      isSuperAdmin: user.isSuperAdmin,
    };
  }
}
