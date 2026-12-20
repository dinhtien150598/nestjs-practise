import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { createAdapter } from '@socket.io/redis-adapter';
import { Redis } from 'ioredis';
import type { Namespace, Server as IoServer, Socket } from 'socket.io';
import type { AuthenticatedUser } from '@app/common';

interface ClientState {
  user: AuthenticatedUser | null;
}

/**
 * Socket.IO gateway:
 * - JWT handshake auth (unauthenticated sockets land in a guest room),
 * - rooms (`user:<id>`, `post:<slug>`) for targeted pushes,
 * - the Redis adapter makes broadcasts fan out across MULTIPLE service
 *   instances via pub/sub (each replica otherwise only sees its own sockets).
 */
@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
  },
})
export class NotificationsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(NotificationsGateway.name);
  private readonly pub = new Redis();
  private readonly sub = new Redis();

  @WebSocketServer()
  server!: Namespace;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  afterInit(_server: IoServer): void {
    // Multi-instance fan-out: publishes go through the pub client, every
    // instance subscribes with its own sub client. The adapter setter lives
    // on the ROOT Server (`namespace.server`), not on the Namespace.
    this.server.server.adapter(createAdapter(this.pub, this.sub));
    this.logger.log('redis adapter attached');
  }

  async handleConnection(client: Socket): Promise<void> {
    const token = client.handshake.auth?.token as string | undefined;
    let user: AuthenticatedUser | null = null;
    if (token) {
      try {
        const claims = await this.jwtService.verifyAsync<
          Record<string, unknown>
        >(token, {
          secret:
            this.configService.get<string>('JWT_ACCESS_SECRET') ??
            'dev-access-secret-change-me',
        });
        user = {
          id: String(claims.sub),
          email: typeof claims.email === 'string' ? claims.email : '',
          roles: (claims.roles as string[]) ?? [],
        };
      } catch {
        user = null; // invalid token -> guest room
      }
    }
    (client as Socket & ClientState).user = user;
    await client.join(user ? `user:${user.id}` : 'guests');
    this.logger.log(
      `client ${client.id} connected (${user ? user.email : 'guest'})`,
    );
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`client ${client.id} disconnected`);
  }

  /** Clients opt into per-slug streams: socket.emit('subscribe', 'my-slug'). */
  @SubscribeMessage('subscribe')
  async subscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() slug: string,
  ): Promise<{ joined: string }> {
    const room = `post:${slug}`;
    await client.join(room);
    return { joined: room };
  }

  broadcast(event: string, payload: unknown): void {
    this.server.emit(event, payload);
  }

  get connectedClients(): number {
    return this.server?.sockets?.size ?? 0;
  }
}
