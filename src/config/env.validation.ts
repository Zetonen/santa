import { plainToInstance, Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

export class EnvironmentVariables {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL: string;

  @IsString()
  @MinLength(32, {
    message:
      'JWT_SECRET must be at least 32 characters (generate one with `openssl rand -base64 32`)',
  })
  JWT_SECRET: string;

  // Comma-separated list of allowed CORS origins
  @IsString()
  @IsNotEmpty()
  FRONTEND_URL: string;

  // Supabase project URL, e.g. https://<project-ref>.supabase.co
  @IsUrl({ require_tld: false })
  SUPABASE_URL: string;

  // Server-only key that can read private Storage buckets:
  // a "secret" key (sb_secret_...) or the legacy service_role key.
  // Never expose it to the frontend.
  @IsString()
  @IsNotEmpty()
  SUPABASE_SECRET_KEY: string;

  // Private Storage bucket holding the voice quotes
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  SUPABASE_VOICE_BUCKET: string = 'Voice';

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3001;
}

export function validate(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config);
  const errors = validateSync(validated, { skipMissingProperties: false });

  if (errors.length > 0) {
    const details = errors
      .flatMap((e) => Object.values(e.constraints ?? {}))
      .map((msg) => `  - ${msg}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  return validated;
}
