import * as dotenv from 'dotenv';
import { Config } from '../types/types';

dotenv.config();

export function getConfig(): Config {
  const requiredEnvVars = [
    'OPENAI_API_KEY',
    'LINKEDIN_ACCESS_TOKEN',
    'LINKEDIN_PERSON_URN',
  ];

  const missing = requiredEnvVars.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      `Please create a .env file based on .env.example`
    );
  }

  return {
    openai: {
      apiKey: process.env.OPENAI_API_KEY!,
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
    },
    linkedin: {
      accessToken: process.env.LINKEDIN_ACCESS_TOKEN!,
      personUrn: process.env.LINKEDIN_PERSON_URN!,
    },
    schedule: {
      enabled: process.env.SCHEDULE_ENABLED === 'true',
      time: process.env.SCHEDULE_TIME || '09:00',
      timezone: process.env.SCHEDULE_TIMEZONE || 'America/New_York',
    },
    post: {
      length: (process.env.POST_LENGTH as 'short' | 'medium' | 'long') || 'medium',
    },
    debug: process.env.DEBUG === 'true',
  };
}

export const config = getConfig();
