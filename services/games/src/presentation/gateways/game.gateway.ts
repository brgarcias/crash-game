import { Logger } from "@nestjs/common";
import {
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";

@WebSocketGateway({
  cors: { origin: "*" },
  transports: ["websocket", "polling"],
})
export class GameGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(GameGateway.name);

  @WebSocketServer()
  server!: Server;

  handleConnection(client: Socket): void {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  emitBettingPhase(payload: {
    roundId: string;
    publicSeed: string;
    bettingEndsAt: string;
  }): void {
    this.server.emit("round:betting", payload);
  }

  emitRoundStarted(payload: { roundId: string }): void {
    this.server.emit("round:started", payload);
  }

  emitMultiplierTick(payload: { multiplier: number }): void {
    this.server.emit("round:tick", payload);
  }

  emitCrash(payload: {
    roundId: string;
    crashMultiplier: number;
    publicSeed: string;
  }): void {
    this.server.emit("round:crashed", payload);
  }

  emitBetConfirmed(payload: {
    betId: string;
    playerId: string;
    playerName: string;
    amountCents: string;
    status: string;
  }): void {
    this.server.emit("bet:confirmed", payload);
  }

  emitCashOut(payload: {
    betId: string;
    playerId: string;
    playerName: string;
    cashOutMultiplier: number;
    payoutCents?: string;
  }): void {
    this.server.emit("bet:cashout", payload);
  }

  emitWaitingConfirmations(payload: {
    roundId: string;
    pendingBets: number;
  }): void {
    this.server.emit("round:waiting-confirmations", payload);
  }
}
