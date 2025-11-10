export enum PostTopic {
  AI_BASICS = 'ai_basics',
  NEW_TECHNOLOGIES = 'new_technologies',
  BUSINESS_BENEFITS = 'business_benefits',
  AI_IN_JOBS = 'ai_in_jobs',
  AI_SECURITY_THREATS = 'ai_security_threats',
  CYBERSECURITY = 'cybersecurity',
  TEAM_ENVIRONMENT = 'team_environment',
  AI_AT_HOME = 'ai_at_home',
}

export interface TopicInfo {
  topic: PostTopic;
  name: string;
  description: string;
  keywords: string[];
}

export interface PostConfig {
  topic: PostTopic;
  length: 'short' | 'medium' | 'long';
  tone: 'professional' | 'casual' | 'educational';
}

export interface GeneratedPost {
  content: string;
  topic: PostTopic;
  hashtags: string[];
  generatedAt: Date;
}

export interface LinkedInPostResponse {
  success: boolean;
  postId?: string;
  error?: string;
}

export interface Config {
  openai: {
    apiKey: string;
    model: string;
  };
  linkedin: {
    accessToken: string;
    personUrn: string;
  };
  schedule: {
    enabled: boolean;
    time: string;
    timezone: string;
  };
  post: {
    length: 'short' | 'medium' | 'long';
  };
  debug: boolean;
}
