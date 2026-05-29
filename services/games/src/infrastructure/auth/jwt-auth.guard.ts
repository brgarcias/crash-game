import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly jwksUri: string;

  constructor() {
    const keycloakUrl = process.env.KEYCLOAK_URL ?? "http://keycloak:8080";
    const realm = process.env.KEYCLOAK_REALM ?? "crash-game";
    this.jwksUri = `${keycloakUrl}/realms/${realm}/protocol/openid-connect/certs`;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      throw new UnauthorizedException("Missing bearer token");
    }

    const token = authHeader.slice(7);

    try {
      const JWKS = createRemoteJWKSet(new URL(this.jwksUri));
      const { payload } = await jwtVerify(token, JWKS);
      (req as any).user = {
        sub: payload.sub as string,
        preferred_username:
          (payload.preferred_username as string) ?? payload.sub,
      };
      return true;
    } catch {
      throw new UnauthorizedException("Invalid or expired token");
    }
  }
}
