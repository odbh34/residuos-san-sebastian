import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { initializeApp, cert, getApps, getApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import type { App } from 'firebase-admin/app';
import { resolve } from 'node:path';

@Injectable()
export class FcmService implements OnModuleInit {
  private readonly logger = new Logger(FcmService.name);
  private initialized = false;
  private app: App | null = null;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const rawPath = this.config.get<string>('FIREBASE_SERVICE_ACCOUNT_PATH');
    if (!rawPath) {
      this.logger.warn(
        'FIREBASE_SERVICE_ACCOUNT_PATH no configurado. FCM no disponible.',
      );
      return;
    }
    try {
      const resolvedPath = resolve(process.cwd(), rawPath);
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const serviceAccount = require(resolvedPath);
      if (getApps().length === 0) {
        this.app = initializeApp({ credential: cert(serviceAccount) });
      } else {
        this.app = getApp();
      }
      this.initialized = true;
      this.logger.log('Firebase Admin inicializado correctamente');
    } catch (e) {
      this.logger.error('Error al inicializar Firebase Admin', e);
    }
  }

  async sendToTopic(topic: string, payload: { title: string; body: string; data?: Record<string, string> }): Promise<void> {
    if (!this.initialized || !this.app) return;
    try {
      await getMessaging(this.app).send({
        topic,
        notification: { title: payload.title, body: payload.body },
        data: payload.data,
        android: { priority: 'high' },
      });
    } catch (e) {
      this.logger.error(`Error enviando a tópico ${topic}`, e);
    }
  }

  async sendToDevice(token: string, payload: { title: string; body: string; data?: Record<string, string> }): Promise<void> {
    if (!this.initialized || !this.app) return;
    try {
      await getMessaging(this.app).send({
        token,
        notification: { title: payload.title, body: payload.body },
        data: payload.data,
        android: { priority: 'high' },
      });
    } catch (e) {
      this.logger.error(`Error enviando a dispositivo`, e);
    }
  }

  async subscribeToTopic(tokens: string[], topic: string): Promise<void> {
    if (!this.initialized || !this.app || tokens.length === 0) return;
    try {
      await getMessaging(this.app).subscribeToTopic(tokens, topic);
    } catch (e) {
      this.logger.error(`Error suscribiendo a tópico ${topic}`, e);
    }
  }

  async unsubscribeFromTopic(tokens: string[], topic: string): Promise<void> {
    if (!this.initialized || !this.app || tokens.length === 0) return;
    try {
      await getMessaging(this.app).unsubscribeFromTopic(tokens, topic);
    } catch (e) {
      this.logger.error(`Error desuscribiendo de tópico ${topic}`, e);
    }
  }
}
