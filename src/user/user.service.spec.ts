import type { Repository } from 'typeorm';
import type { VoiceService } from 'src/voice/voice.service';
import { User } from './entities/user.entity';
import { UserService } from './user.service';

const makeUser = (fields: Partial<User> = {}) =>
  Object.assign(new User(), {
    id: 5,
    login: 'max',
    password: 'secret',
    name: 'Max',
    quote: 'Хочу книжку',
    voicePath: 'Max.mp3',
    userImg: 'https://res.cloudinary.com/front.jpg',
    userImgBack: null,
    recipientId: 8,
    ...fields,
  });

describe('UserService.toPublicUser', () => {
  let getVoiceUrl: jest.Mock;
  let service: UserService;

  beforeEach(() => {
    getVoiceUrl = jest.fn().mockResolvedValue('https://x.supabase.co/signed');
    const voiceService = { getVoiceUrl } as unknown as VoiceService;
    service = new UserService({} as Repository<User>, voiceService);
  });

  it('hides secrets and voicePath, adds signed voiceUrl', async () => {
    const user = makeUser();
    const result = await service.toPublicUser(user);

    expect(getVoiceUrl).toHaveBeenCalledWith(user);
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

  it('sends both card photos when the back one is set', async () => {
    const result = await service.toPublicUser(
      makeUser({ userImgBack: 'https://res.cloudinary.com/back.jpg' }),
    );

    expect(result).toMatchObject({
      userImg: 'https://res.cloudinary.com/front.jpg',
      userImgBack: 'https://res.cloudinary.com/back.jpg',
    });
  });

  it.each([null, undefined, '', '   '])(
    'sends userImgBack as null for %p (single-sided card)',
    async (back) => {
      const result = await service.toPublicUser(
        makeUser({ userImgBack: back as string | null }),
      );

      expect(result).toHaveProperty('userImgBack', null);
      expect(result).toHaveProperty(
        'userImg',
        'https://res.cloudinary.com/front.jpg',
      );
    },
  );
});
