"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const prisma_service_1 = require("../../common/prisma/prisma.service");
const bcrypt = require("bcrypt");
let AuthService = class AuthService {
    constructor(prisma, jwtService) {
        this.prisma = prisma;
        this.jwtService = jwtService;
    }
    async login(username, password, tenantId) {
        let user;
        if (tenantId) {
            user = await this.prisma.user.findUnique({
                where: {
                    tenantId_username: { tenantId, username },
                },
                include: { tenant: true },
            });
        }
        else {
            const users = await this.prisma.user.findMany({
                where: { username },
                include: { tenant: true },
            });
            if (users.length === 0) {
                throw new common_1.UnauthorizedException('用户名或密码错误');
            }
            if (users.length > 1) {
                throw new common_1.BadRequestException('请指定租户');
            }
            user = users[0];
        }
        if (!user) {
            throw new common_1.UnauthorizedException('用户名或密码错误');
        }
        if (user.status !== 'active') {
            throw new common_1.UnauthorizedException('账号已被禁用');
        }
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            throw new common_1.UnauthorizedException('用户名或密码错误');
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
    async getCurrentUser(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { tenant: true },
        });
        if (!user) {
            throw new common_1.UnauthorizedException('用户不存在');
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
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService])
], AuthService);
//# sourceMappingURL=auth.service.js.map