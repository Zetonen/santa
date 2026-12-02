import { Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LocalAuthGuard } from './guards/local-auth.guards';
import { JwtAuthRequest, LocalAuthRequest } from 'src/user/types/type';
import { User } from 'src/user/entities/user.entity';
import { JwtAuthGuard } from './guards/jwt-auth.guads';
import { UserService } from 'src/user/user.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
  ) {}

  @UseGuards(LocalAuthGuard)
  @Post('login')
  async login(@Req() req: LocalAuthRequest) {
    const { user, token } = req.user;
    const [profile, recipient] = await this.loadProfile(user);

    if (recipient) {
      return { user: { ...profile, recipient }, token };
    }
    return { user: profile, token };
  }

  @Post()
  logout() {}

  @UseGuards(JwtAuthGuard)
  @Get('refresh')
  async refresh(@Req() req: JwtAuthRequest) {
    const [profile, recipient] = await this.loadProfile(req.user);

    if (recipient) {
      return { ...profile, recipient };
    }
    return { user: profile };
  }

  // The user and their recipient, both in public shape (see toPublicUser).
  private loadProfile(user: User) {
    return Promise.all([
      this.userService.toPublicUser(user),
      user.recipientId
        ? this.authService
            .findOneById(user.recipientId)
            .then((recipient) => this.userService.toPublicUser(recipient))
        : null,
    ]);
  }
}
