#!/usr/bin/env node

import { TopicManager } from '../services/topicManager';
import { PostGenerator } from '../services/postGenerator';
import { LinkedInService } from '../services/linkedinService';
import { PostConfig } from '../types/types';
import { config } from '../config/config';
import * as readline from 'readline';

async function askForConfirmation(post: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    console.log('\n========================================');
    console.log('Generated Post:');
    console.log('========================================\n');
    console.log(post);
    console.log('\n========================================\n');

    rl.question('Do you want to publish this post to LinkedIn? (yes/no): ', (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y');
    });
  });
}

async function postToLinkedIn() {
  const topicManager = new TopicManager();
  const postGenerator = new PostGenerator();
  const linkedinService = new LinkedInService();

  try {
    console.log('\n========================================');
    console.log('Generate and Post to LinkedIn');
    console.log('========================================\n');

    // Test LinkedIn connection first
    console.log('Testing LinkedIn API connection...');
    const isConnected = await linkedinService.testConnection();

    if (!isConnected) {
      console.error('\n✗ LinkedIn API connection failed. Please check your credentials.');
      process.exit(1);
    }

    console.log('✓ LinkedIn API connection successful\n');

    // Get next topic
    const topicInfo = topicManager.getNextTopic();
    console.log(`Selected topic: ${topicInfo.name}`);

    // Generate post
    const postConfig: PostConfig = {
      topic: topicInfo.topic,
      length: config.post.length,
      tone: 'professional',
    };

    console.log('Generating post...\n');
    const generatedPost = await postGenerator.generatePost(topicInfo, postConfig);

    const fullPost = postGenerator.formatPostForLinkedIn(generatedPost);

    // Ask for confirmation
    const confirmed = await askForConfirmation(fullPost);

    if (!confirmed) {
      console.log('\nPost cancelled. Not published to LinkedIn.');
      process.exit(0);
    }

    // Publish to LinkedIn
    console.log('\nPublishing to LinkedIn...');
    const result = await linkedinService.publishPost(generatedPost);

    if (result.success) {
      console.log('\n✓ Post published successfully!');
      console.log('Post ID:', result.postId);
      console.log('\n========================================');
    } else {
      console.error('\n✗ Failed to publish post:', result.error);
      process.exit(1);
    }
  } catch (error) {
    console.error('\nError:', error);
    process.exit(1);
  }
}

postToLinkedIn();
