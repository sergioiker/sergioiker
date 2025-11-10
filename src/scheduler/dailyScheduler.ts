import * as cron from 'node-cron';
import { config } from '../config/config';
import { TopicManager } from '../services/topicManager';
import { PostGenerator } from '../services/postGenerator';
import { LinkedInService } from '../services/linkedinService';
import { PostConfig } from '../types/types';

export class DailyScheduler {
  private topicManager: TopicManager;
  private postGenerator: PostGenerator;
  private linkedinService: LinkedInService;
  private isRunning: boolean = false;

  constructor() {
    this.topicManager = new TopicManager();
    this.postGenerator = new PostGenerator();
    this.linkedinService = new LinkedInService();
  }

  private async generateAndPost(): Promise<void> {
    if (this.isRunning) {
      console.log('Post generation already in progress, skipping...');
      return;
    }

    this.isRunning = true;

    try {
      console.log('\n========================================');
      console.log('Starting daily post generation...');
      console.log('Time:', new Date().toISOString());
      console.log('========================================\n');

      // Get next topic
      const topicInfo = this.topicManager.getNextTopic();
      console.log(`Selected topic: ${topicInfo.name}`);

      // Generate post
      const postConfig: PostConfig = {
        topic: topicInfo.topic,
        length: config.post.length,
        tone: 'professional',
      };

      console.log('Generating post with AI...');
      const generatedPost = await this.postGenerator.generatePost(
        topicInfo,
        postConfig
      );

      console.log('\n--- Generated Post ---');
      console.log(generatedPost.content);
      console.log('\nHashtags:', generatedPost.hashtags.join(' '));
      console.log('----------------------\n');

      // Publish to LinkedIn
      console.log('Publishing to LinkedIn...');
      const result = await this.linkedinService.publishPost(generatedPost);

      if (result.success) {
        console.log('✓ Post published successfully!');
        console.log('Post ID:', result.postId);
      } else {
        console.error('✗ Failed to publish post:', result.error);
      }

      console.log('\n========================================');
      console.log('Daily post generation completed!');
      console.log('========================================\n');
    } catch (error) {
      console.error('\n✗ Error during post generation:', error);
    } finally {
      this.isRunning = false;
    }
  }

  public async runOnce(): Promise<void> {
    await this.generateAndPost();
  }

  public start(): void {
    if (!config.schedule.enabled) {
      console.log('Scheduling is disabled in configuration');
      return;
    }

    console.log('\n========================================');
    console.log('LinkedIn AI Post Agent - Scheduler');
    console.log('========================================');
    console.log(`Schedule: Daily at ${config.schedule.time}`);
    console.log(`Timezone: ${config.schedule.timezone}`);
    console.log(`Post length: ${config.post.length}`);
    console.log('========================================\n');

    // Convert time (HH:MM) to cron format
    const [hour, minute] = config.schedule.time.split(':');
    const cronExpression = `${minute} ${hour} * * *`;

    console.log(`Cron expression: ${cronExpression}`);
    console.log('Scheduler started. Press Ctrl+C to stop.\n');

    // Schedule the job
    cron.schedule(cronExpression, () => {
      this.generateAndPost();
    }, {
      timezone: config.schedule.timezone,
    });

    // Optional: Run immediately on startup for testing
    if (config.debug) {
      console.log('Debug mode: Running once immediately...\n');
      this.generateAndPost();
    }

    // Keep the process running
    console.log('Waiting for scheduled time...\n');
  }

  public async testServices(): Promise<void> {
    console.log('\n========================================');
    console.log('Testing Services');
    console.log('========================================\n');

    // Test topic manager
    console.log('1. Testing Topic Manager...');
    const topic = this.topicManager.getNextTopic();
    console.log(`   ✓ Next topic: ${topic.name}`);

    // Test LinkedIn connection
    console.log('\n2. Testing LinkedIn API connection...');
    const isConnected = await this.linkedinService.testConnection();
    if (isConnected) {
      console.log('   ✓ LinkedIn API connection successful');
    } else {
      console.log('   ✗ LinkedIn API connection failed');
    }

    // Test post generation (without publishing)
    console.log('\n3. Testing Post Generation...');
    try {
      const postConfig: PostConfig = {
        topic: topic.topic,
        length: 'short',
        tone: 'professional',
      };
      const generatedPost = await this.postGenerator.generatePost(topic, postConfig);
      console.log('   ✓ Post generated successfully');
      console.log('\n   Preview:');
      console.log('   ' + generatedPost.content.substring(0, 100) + '...');
    } catch (error) {
      console.log('   ✗ Post generation failed:', error);
    }

    console.log('\n========================================');
    console.log('Testing completed!');
    console.log('========================================\n');
  }
}
