import { Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CreateWalletUseCase } from "@/application/use-cases/create-wallet.use-case";
import { GetWalletUseCase } from "@/application/use-cases/get-wallet.use-case";
import {
  CurrentUser,
  type CurrentUserPayload,
} from "@/infrastructure/auth/current-user.decorator";
import { JwtAuthGuard } from "@/infrastructure/auth/jwt-auth.guard";

@ApiTags("wallets")
@Controller()
export class WalletsController {
  constructor(
    private readonly createWallet: CreateWalletUseCase,
    private readonly getWallet: GetWalletUseCase,
  ) {}

  @Get("health")
  @ApiOperation({ summary: "Health check" })
  health(): { status: string; service: string } {
    return { status: "ok", service: "wallets" };
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Create wallet for authenticated player" })
  async create(@CurrentUser() user: CurrentUserPayload) {
    const result = await this.createWallet.execute(user.sub);
    return {
      walletId: result.walletId,
      playerId: result.playerId,
      balanceCents: result.balanceCents.toString(),
    };
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get authenticated player wallet and balance" })
  async me(@CurrentUser() user: CurrentUserPayload) {
    const wallet = await this.getWallet.execute(user.sub);
    return {
      walletId: wallet.id,
      playerId: wallet.playerId,
      balanceCents: wallet.balanceCents.toString(),
    };
  }
}
