import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('user')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Exclude()
  @Column()
  login: string;

  @Exclude()
  @Column()
  password: string;

  @Column()
  name: string;

  // Text quote is optional now: a user may have text, voice, or both
  // (when both exist the frontend plays the voice).
  @Column({ type: 'varchar', nullable: true })
  quote: string | null;

  // File name in the Supabase Storage voice bucket, e.g. "Max.mp3".
  // Filled/cleared by hand in the DB. Never sent to the client: the API
  // returns a short-lived signed `voiceUrl` instead (see VoiceService).
  @Exclude()
  @Column({ type: 'varchar', nullable: true })
  voicePath: string | null;

  // Front side of the person's card (Cloudinary URL).
  @Column()
  userImg: string;

  // Optional back side of the card (Cloudinary URL), filled/cleared by hand
  // in the DB. null = single-sided card, the frontend shows no flip control.
  @Column({ type: 'varchar', nullable: true })
  userImgBack: string | null;

  @Exclude()
  @Column({
    type: 'int',
    default: null,
    nullable: true,
    transformer: {
      to: (value: number) => value,
      from: (value: string): number => parseFloat(value),
    },
  })
  recipientId: number | null;

  @Exclude()
  @CreateDateColumn()
  createdAt: Date;

  @Exclude()
  @UpdateDateColumn()
  updateAt: Date;
}
