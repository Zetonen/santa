import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { StorageClient } from '@supabase/storage-js';
import { instanceToPlain } from 'class-transformer';
import { User } from 'src/user/entities/user.entity';

export const SUPABASE_STORAGE = Symbol('SUPABASE_STORAGE');

// .../storage/v1/object/{sign|public|authenticated}/<bucket>/<path>
const STORAGE_URL_PATH =
  /\/storage\/v1\/object\/(?:sign|public|authenticated)\/(.+)$/;

const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

// How long a voice link handed to the frontend stays playable.
export const VOICE_URL_TTL_SEC = 12 * 60 * 60;

/**
 * Voice files live in a private Supabase Storage bucket and are managed by
 * hand (upload in Storage, put the file name into user.voicePath). The API
 * never exposes the path — only a short-lived signed URL.
 */
@Injectable()
export class VoiceService {
  private readonly logger = new Logger(VoiceService.name);
  private readonly bucket: string;

  constructor(
    @Inject(SUPABASE_STORAGE) private readonly storage: StorageClient,
    config: ConfigService,
  ) {
    this.bucket = config.getOrThrow<string>('SUPABASE_VOICE_BUCKET');
  }

  /** Serialized user (same as before) plus `voiceUrl: string | null`. */
  async toPublicUser(user: User) {
    return { ...instanceToPlain(user), voiceUrl: await this.getVoiceUrl(user) };
  }

  async getVoiceUrl(user: User): Promise<string | null> {
    const path = this.normalizePath(user.voicePath);
    if (!path) return null;

    const { data, error } = await this.storage
      .from(this.bucket)
      .createSignedUrl(path, VOICE_URL_TTL_SEC);

    if (error) {
      // Missing file or Storage hiccup: fall back to the text quote
      // instead of failing the whole login.
      this.logger.warn(
        `Cannot sign voice for user ${user.id} ("${path}"): ${error.message}`,
      );
      return null;
    }
    return data.signedUrl;
  }

  // Accepts "Max.mp3", "/Max.mp3", "Voice/Max.mp3" (bucket prefix) and a
  // full Storage URL copied from the dashboard (signed or public, the
  // ?token=... part is ignored — a fresh link is signed every time).
  private normalizePath(raw: string | null | undefined): string | null {
    let path = raw?.trim();
    if (!path) return null;

    const fromUrl = STORAGE_URL_PATH.exec(path.split('?')[0]);
    if (fromUrl) path = safeDecode(fromUrl[1]);

    path = path.replace(/^\/+/, '');
    if (path.startsWith(`${this.bucket}/`)) {
      path = path.slice(this.bucket.length + 1);
    }
    return path || null;
  }
}
