import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from 'src/users/users.service';
import { ResponseUserDto } from 'src/users/dto/response-user.dto';
import { WorkersService } from 'src/workers/workers.service';
import { WorkerRole } from 'src/workers/enum/worker-role.enum';
import { CreateWorkerDto } from 'src/workers/dto/create-worker.dto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ResponseAuthDto } from './dto/response-auth.dto';
import { AccountKind } from './enum/account-kind.enum';
import { JwtPayload } from './strategies/jwt/interface/user.request.interface';
import { generateSecureToken, hashToken } from 'src/common/utils/token.util';
import { DataSource } from 'typeorm';
import { PasswordResetToken } from './entity/password-reset-token.entity';
import { IsNull } from 'typeorm/browser';
import { ConfigService } from '@nestjs/config';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { User } from 'src/users/user.entity';
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
    private userService: UsersService,
    private workersService: WorkersService,
    private jwtService: JwtService,
    private mailService: MailService,
  ) {}

  private sign(payload: JwtPayload): ResponseAuthDto {
    return {
      accessToken: this.jwtService.sign(payload),
    };
  }

  async register(dto: RegisterDto): Promise<ResponseAuthDto> {
    await this.userService.create(dto);

    return this.login({
      email: dto.email,
      password: dto.password,
    });
  }

  async login(dto: LoginDto): Promise<ResponseAuthDto> {
    const user = await this.userService.findByEmail(dto.email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.sign({
      id: user.id,
      email: user.email,
      kind: AccountKind.USER,
    });
  }

  // Public business sign-up always creates an owner. Employees are created by
  // their owner, admins only through the seed script.
  async registerBusiness(dto: CreateWorkerDto): Promise<ResponseAuthDto> {
    await this.workersService.create(dto, WorkerRole.OWNER);

    return this.loginBusiness({
      email: dto.email,
      password: dto.password,
    });
  }

  async loginBusiness(dto: LoginDto): Promise<ResponseAuthDto> {
    const worker = await this.workersService.findByEmailWithPassword(dto.email);

    const isPasswordValid =
      worker !== null && (await bcrypt.compare(dto.password, worker.password));

    if (!worker || !isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.sign({
      id: worker.id,
      email: worker.email,
      kind: AccountKind.WORKER,
      role: worker.role,
      restaurantId: worker.restaurantId,
    });
  }

  async me(userId: number): Promise<ResponseUserDto> {
    return this.userService.findOne(userId);
  }

  async businessMe(workerId: number) {
    return this.workersService.findOne(workerId);
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.userService.findByEmail(email);

    if (!user) {
      return;
    }

    const { token, tokenHash } = generateSecureToken();
    const expiresInMinutes = 30;
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await this.dataSource.transaction(async (manager) => {
      const tokenRepository = manager.getRepository(PasswordResetToken);

      await tokenRepository.update(
        {
          user: { id: user.id },
          usedAt: IsNull(),
        },
        {
          usedAt: new Date(),
        },
      );

      await tokenRepository.save(
        tokenRepository.create({
          user,
          tokenHash,
          expiresAt,
          usedAt: null,
        }),
      );
    });

    const resetUrl =
      `${this.configService.getOrThrow('FRONTEND_URL')}` +
      `/reset-password?token=${encodeURIComponent(token)}`;

    await this.mailService.sendPasswordResetEmail({
      email: user.email,
      resetUrl: resetUrl.toString(),
      expiresInMinutes,
    });
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const tokenHash = hashToken(dto.token);

    await this.dataSource.transaction(async (manager) => {
      const tokenRepository = manager.getRepository(PasswordResetToken);
      const userRepository = manager.getRepository(User);

      const resetToken = await tokenRepository.findOne({
        where: { tokenHash },
        relations: { user: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (
        !resetToken ||
        resetToken.usedAt ||
        resetToken.expiresAt <= new Date()
      ) {
        throw new BadRequestException('Invalid or expired reset token');
      }

      const hashedPassword = await bcrypt.hash(dto.newPassword, 12);

      await userRepository.update(resetToken.user.id, {
        password: hashedPassword,
      });

      resetToken.usedAt = new Date();

      await tokenRepository.save(resetToken);

      await tokenRepository.update(
        {
          user: { id: resetToken.user.id },
          usedAt: IsNull(),
        },
        {
          usedAt: new Date(),
        },
      );
    });
  }
}
