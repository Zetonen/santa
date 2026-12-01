import { ConfigService } from '@nestjs/config';
import type { StorageClient } from '@supabase/storage-js';
import { User } from 'src/user/entities/user.entity';
import { VOICE_URL_TTL_SEC, VoiceService } from './voice.service';

const makeUser = (voicePath: string | null) =>
  Object.assign(new User(), {
    id: 5,
    login: 'max',
    password: 'secret',
    name: 'Max',
    quote: 'Хочу книжку',
    voicePath,
    recipientId: 8,
  });

describe('VoiceService', () => {
  let createSignedUrl: jest.Mock;
  let from: jest.Mock;
  let service: VoiceService;

  beforeEach(() => {
    createSignedUrl = jest.fn().mockResolvedValue({
      data: { signedUrl: 'https://x.supabase.co/signed' },
      error: null,
    });
    from = jest.fn(() => ({ createSignedUrl }));
    const storage = { from } as unknown as StorageClient;
    const config = {
      getOrThrow: () => 'Voice',
    } as unknown as ConfigService;
    service = new VoiceService(storage, config);
  });

  it('returns null and does not call Storage when there is no voice', async () => {
    expect(await service.getVoiceUrl(makeUser(null))).toBeNull();
    expect(await service.getVoiceUrl(makeUser('  '))).toBeNull();
    expect(from).not.toHaveBeenCalled();
  });

  it('signs the file from the voice bucket with the TTL', async () => {
    const url = await service.getVoiceUrl(makeUser('Max.mp3'));

    expect(url).toBe('https://x.supabase.co/signed');
    expect(from).toHaveBeenCalledWith('Voice');
    expect(createSignedUrl).toHaveBeenCalledWith('Max.mp3', VOICE_URL_TTL_SEC);
  });

  it.each([
    'Voice/Max.mp3',
    '/Max.mp3',
    ' Max.mp3 ',
    'https://abc.supabase.co/storage/v1/object/sign/Voice/Max.mp3?token=eyJ.x.y',
    'https://abc.supabase.co/storage/v1/object/public/Voice/Max.mp3',
  ])('normalizes path %p', async (path) => {
    await service.getVoiceUrl(makeUser(path));
    expect(createSignedUrl).toHaveBeenCalledWith('Max.mp3', VOICE_URL_TTL_SEC);
  });

  it('falls back to null when Storage fails (e.g. file deleted)', async () => {
    createSignedUrl.mockResolvedValue({
      data: null,
      error: new Error('Object not found'),
    });
    expect(await service.getVoiceUrl(makeUser('Gone.mp3'))).toBeNull();
  });

  it('toPublicUser hides secrets and voicePath, adds voiceUrl', async () => {
    const result = await service.toPublicUser(makeUser('Max.mp3'));

    expect(result).toMatchObject({
      id: 5,
      name: 'Max',
      quote: 'Хочу книжку',
      voiceUrl: 'https://x.supabase.co/signed',
    });
    expect(result).not.toHaveProperty('voicePath');
    expect(result).not.toHaveProperty('password');
    expect(result).not.toHaveProperty('login');
    expect(result).not.toHaveProperty('recipientId');
  });
});
