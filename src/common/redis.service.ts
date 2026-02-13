import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client!: RedisClientType;
  private readonly logger = new Logger(RedisService.name);
  private readonly CONFIRMATIONS_KEY = 'pin_confirmations';

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    this.client = createClient({
      url: this.configService.get('REDIS_URL', 'redis://localhost:6379'),
    });

    this.client.on('error', (err) => {
      this.logger.error('Redis Client Error', err);
    });

    this.client.on('connect', () => {
      this.logger.log('Redis Client Connected');
    });

    await this.client.connect();
  }

  async onModuleDestroy() {
    await this.client.quit();
  }


  async addConfirmation(reservationId: string, timestamp: number): Promise<void> {
    try {
      await this.client.zAdd(this.CONFIRMATIONS_KEY, {
        score: timestamp,
        value: reservationId,
      });
    } catch (error) {
      this.logger.error('Error adding confirmation to Redis', error);
    }
  }


  async getRecentConfirmations(
    startTimestamp: number,
    endTimestamp: number,
  ): Promise<string[]> {
    try {
      const confirmations = await this.client.zRangeByScore(
        this.CONFIRMATIONS_KEY,
        startTimestamp,
        endTimestamp,
      );
      return confirmations;
    } catch (error) {
      this.logger.error('Error getting confirmations from Redis', error);
      return [];
    }
  }


  async cleanupOldConfirmations(beforeTimestamp: number): Promise<void> {
    try {
      await this.client.zRemRangeByScore(
        this.CONFIRMATIONS_KEY,
        '-inf',
        beforeTimestamp,
      );
    } catch (error) {
      this.logger.error('Error cleaning up old confirmations', error);
    }
  }


  async getConfirmationCount(): Promise<number> {
    try {
      return await this.client.zCard(this.CONFIRMATIONS_KEY);
    } catch (error) {
      this.logger.error('Error getting confirmation count', error);
      return 0;
    }
  }
}
