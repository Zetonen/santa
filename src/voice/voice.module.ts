import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageClient } from '@supabase/storage-js';
import { SUPABASE_STORAGE, VoiceService } from './voice.service';

@Module({
  providers: [
    {
      // Storage-only client: the full @supabase/supabase-js also boots
      // Realtime, which needs a native WebSocket (missing in Node 20).
      provide: SUPABASE_STORAGE,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config
          .getOrThrow<string>('SUPABASE_URL')
          .replace(/\/+$/, '');
        const key = config.getOrThrow<string>('SUPABASE_SECRET_KEY');
        return new StorageClient(`${url}/storage/v1`, {
          apikey: key,
          Authorization: `Bearer ${key}`,
        });
      },
    },
    VoiceService,
  ],
  exports: [VoiceService],
})
export class VoiceModule {}
