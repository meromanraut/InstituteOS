import {
  Injectable,
  CanActivate,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../entity/user.entity.js';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { type Request, type Response } from 'express';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse<Response>();

    const accessToken = this.extractAccessTokenFromHeader(request);

    if (!accessToken && !this.extractRefreshToken(request)) {
      throw new UnauthorizedException();
    }

    try {
      const payload = this.extractAccessPayload(accessToken || '');
      await this.check(payload);

      request['user'] = payload;

      return true;
    } catch {
      const refreshToken = this.extractRefreshToken(request);

      if (!refreshToken) {
        throw new UnauthorizedException('Refresh token is required');
      }

      try {
        const refreshPayload = this.extractRefreshPayload(refreshToken);

        await this.check(refreshPayload);
        const { iat, exp, ...userPayload } = refreshPayload;

        const newAccessToken = this.createAccessToken(userPayload);

        request['user'] = userPayload;

        response.setHeader('Authorization', `Bearer ${newAccessToken}`);

        return true;
      } catch {
        throw new UnauthorizedException('Invalid or expired refresh token');
      }
    }
  }

  private async check(payload: { id: string; role: string; version: number }) {
    if (
      !payload.id ||
      typeof payload.version !== 'number' ||
      !payload.role ||
      !(await this.users.existsBy({
        id: payload.id,
        role: payload.role as User['role'],
        sessionVersion: payload.version,
      }))
    )
      throw new UnauthorizedException();
  }
  private extractAccessTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }

  private extractAccessPayload(accessToken: string) {
    const payload = this.jwtService.verify(accessToken, {
      secret: this.configService.get<string>('ACCESS_TOKEN_SECRET'),
    });
    return payload;
  }

  private extractRefreshToken(request: Request): string | undefined {
    return request.cookies?.refreshToken;
  }

  private extractRefreshPayload(refreshToken: string) {
    const payload = this.jwtService.verify(refreshToken, {
      secret: this.configService.get<string>('REFRESH_TOKEN_SECRET'),
    });
    return payload;
  }

  private createAccessToken(payload: {
    id: string;
    name: string;
    email: string;
    role: string;
  }): string {
    const token = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('ACCESS_TOKEN_SECRET'),
      expiresIn: '5m',
    });
    return token;
  }
}
