import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { WhatsAppController } from './whatsapp.controller';
@Module({ imports:[AuthModule], controllers:[WhatsAppController] })
export class WhatsAppModule {}
