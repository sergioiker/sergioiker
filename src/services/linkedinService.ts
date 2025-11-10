import axios, { AxiosInstance } from 'axios';
import { GeneratedPost, LinkedInPostResponse } from '../types/types';
import { config } from '../config/config';
import * as fs from 'fs';
import * as path from 'path';

export class LinkedInService {
  private client: AxiosInstance;
  private postsLogFile = path.join(process.cwd(), 'data', 'posts-log.json');

  constructor() {
    this.client = axios.create({
      baseURL: 'https://api.linkedin.com/v2',
      headers: {
        'Authorization': `Bearer ${config.linkedin.accessToken}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
      },
    });
  }

  public async publishPost(post: GeneratedPost): Promise<LinkedInPostResponse> {
    try {
      const postContent = `${post.content}\n\n${post.hashtags.join(' ')}`;

      const payload = {
        author: config.linkedin.personUrn,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: {
              text: postContent,
            },
            shareMediaCategory: 'NONE',
          },
        },
        visibility: {
          'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
        },
      };

      if (config.debug) {
        console.log('\n=== Publishing to LinkedIn ===');
        console.log('Payload:', JSON.stringify(payload, null, 2));
      }

      const response = await this.client.post('/ugcPosts', payload);

      const postId = response.data.id;

      // Log the published post
      this.logPublishedPost(post, postId);

      if (config.debug) {
        console.log('Post published successfully!');
        console.log('Post ID:', postId);
        console.log('==============================\n');
      }

      return {
        success: true,
        postId,
      };
    } catch (error) {
      console.error('Error publishing to LinkedIn:', error);

      let errorMessage = 'Unknown error';
      if (axios.isAxiosError(error)) {
        errorMessage = error.response?.data?.message || error.message;
        console.error('Response data:', error.response?.data);
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  private logPublishedPost(post: GeneratedPost, postId: string): void {
    try {
      const dir = path.dirname(this.postsLogFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      let logs: any[] = [];
      if (fs.existsSync(this.postsLogFile)) {
        const data = fs.readFileSync(this.postsLogFile, 'utf-8');
        logs = JSON.parse(data);
      }

      logs.push({
        postId,
        topic: post.topic,
        content: post.content,
        hashtags: post.hashtags,
        generatedAt: post.generatedAt,
        publishedAt: new Date().toISOString(),
      });

      fs.writeFileSync(this.postsLogFile, JSON.stringify(logs, null, 2));
    } catch (error) {
      console.error('Error logging published post:', error);
    }
  }

  public async testConnection(): Promise<boolean> {
    try {
      // Test the connection by fetching the user profile
      const response = await this.client.get('/me');

      if (config.debug) {
        console.log('LinkedIn API connection test successful');
        console.log('User:', response.data);
      }

      return true;
    } catch (error) {
      console.error('LinkedIn API connection test failed:', error);
      if (axios.isAxiosError(error)) {
        console.error('Response:', error.response?.data);
      }
      return false;
    }
  }

  public getPublishedPosts(days: number = 30): any[] {
    try {
      if (!fs.existsSync(this.postsLogFile)) {
        return [];
      }

      const data = fs.readFileSync(this.postsLogFile, 'utf-8');
      const logs = JSON.parse(data);

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);

      return logs.filter(
        (log: any) => new Date(log.publishedAt) >= cutoffDate
      );
    } catch (error) {
      console.error('Error reading posts log:', error);
      return [];
    }
  }
}
