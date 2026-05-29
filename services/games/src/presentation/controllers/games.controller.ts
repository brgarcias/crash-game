import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from "@nestjs/swagger";
import { GetCurrentRoundQuery } from "@/application/queries/get-current-round.query";
import { GetMyBetsQuery } from "@/application/queries/get-my-bets.query";
import { GetRoundHistoryQuery } from "@/application/queries/get-round-history.query";
import { VerifyRoundQuery } from "@/application/queries/verify-round.query";
import { CashOutUseCase } from "@/application/use-cases/cash-out.use-case";
import { PlaceBetUseCase } from "@/application/use-cases/place-bet.use-case";
import {
  CurrentUser,
  type CurrentUserPayload,
} from "@/infrastructure/auth/current-user.decorator";
import { JwtAuthGuard } from "@/infrastructure/auth/jwt-auth.guard";
import { GameEngineService } from "@/infrastructure/game-engine/game-engine.service";
import { PlaceBetDto } from "../dtos/place-bet.dto";

@ApiTags("games")
@Controller()
export class GamesController {
  constructor(
    private readonly placeBetUseCase: PlaceBetUseCase,
    private readonly cashOutUseCase: CashOutUseCase,
    private readonly getCurrentRound: GetCurrentRoundQuery,
    private readonly getRoundHistory: GetRoundHistoryQuery,
    private readonly getMyBets: GetMyBetsQuery,
    private readonly verifyRound: VerifyRoundQuery,
    private readonly gameEngine: GameEngineService,
  ) {}

  @Get("health")
  @ApiOperation({ summary: "Health check" })
  health(): { status: string; service: string } {
    return { status: "ok", service: "games" };
  }

  @Get("rounds/current")
  @ApiOperation({ summary: "Get current round state with all bets" })
  async currentRound() {
    const round = await this.getCurrentRound.execute();
    if (!round) return { status: "waiting", bets: [] };

    const multiplier = round.isRunning
      ? this.gameEngine.getCurrentMultiplier()
      : null;

    return {
      roundId: round.id,
      status: round.status,
      publicSeed: round.publicSeed,
      crashPoint: round.isCrashed ? round.crashPoint : undefined,
      multiplier,
      startedAt: round.startedAt,
      crashedAt: round.crashedAt,
      bets: round.bets.map((b) => ({
        betId: b.id,
        playerId: b.playerId,
        playerName: b.playerName,
        amountCents: b.amountCents.toString(),
        status: b.status,
        cashOutMultiplier: b.cashOutMultiplier,
        payoutCents: b.payoutCents?.toString() ?? null,
      })),
    };
  }

  @Get("rounds/history")
  @ApiOperation({ summary: "Get paginated round history" })
  @ApiQuery({ name: "limit", required: false, type: Number })
  @ApiQuery({ name: "offset", required: false, type: Number })
  async roundHistory(
    @Query("limit") limit = "20",
    @Query("offset") offset = "0",
  ) {
    const rounds = await this.getRoundHistory.execute(
      Number.parseInt(limit, 10),
      Number.parseInt(offset, 10),
    );
    return {
      rounds: rounds.map((r) => ({
        roundId: r.id,
        crashPoint: r.crashPoint,
        publicSeed: r.publicSeed,
        crashedAt: r.crashedAt,
        betCount: r.bets.length,
      })),
    };
  }

  @Get("rounds/:roundId/verify")
  @ApiOperation({ summary: "Verify provably fair result for a round" })
  async verify(@Param("roundId") roundId: string) {
    return this.verifyRound.execute(roundId);
  }

  @Get("bets/me")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get authenticated player bet history" })
  @ApiQuery({ name: "limit", required: false, type: Number })
  @ApiQuery({ name: "offset", required: false, type: Number })
  async myBets(
    @CurrentUser() user: CurrentUserPayload,
    @Query("limit") limit = "20",
    @Query("offset") offset = "0",
  ) {
    const bets = await this.getMyBets.execute(
      user.sub,
      Number.parseInt(limit, 10),
      Number.parseInt(offset, 10),
    );
    return {
      bets: bets.map((b) => ({
        betId: b.id,
        roundId: b.roundId,
        amountCents: b.amountCents.toString(),
        status: b.status,
        cashOutMultiplier: b.cashOutMultiplier,
        payoutCents: b.payoutCents?.toString() ?? null,
      })),
    };
  }

  @Post("bet")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Place a bet on the current round" })
  async placeBet(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: PlaceBetDto,
  ) {
    const result = await this.placeBetUseCase.execute({
      playerId: user.sub,
      playerName: user.preferred_username,
      amountCents: BigInt(dto.amountCents),
    });
    return {
      betId: result.betId,
      roundId: result.roundId,
      amountCents: result.amountCents.toString(),
      status: result.status,
    };
  }

  @Post("bet/cashout")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Cash out current active bet" })
  async cashOut(@CurrentUser() user: CurrentUserPayload) {
    const result = await this.cashOutUseCase.execute({ playerId: user.sub });
    return {
      betId: result.betId,
      payoutCents: result.payoutCents.toString(),
      cashOutMultiplier: result.cashOutMultiplier,
    };
  }
}
