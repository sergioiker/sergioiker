#!/usr/bin/env node

import { TopicManager } from '../services/topicManager';
import { PostGenerator } from '../services/postGenerator';
import { PostConfig, PostTopic } from '../types/types';
import { config } from '../config/config';

async function generatePost() {
  const args = process.argv.slice(2);
  const topicArg = args[0];

  const topicManager = new TopicManager();
  const postGenerator = new PostGenerator();

  try {
    let topicInfo;

    if (topicArg) {
      // Use specified topic
      topicInfo = topicManager.getTopicByType(topicArg as PostTopic);
      if (!topicInfo) {
        console.error(`Invalid topic: ${topicArg}`);
        console.log('\nAvailable topics:');
        topicManager.getAllTopics().forEach((t) => {
          console.log(`  - ${t.topic}: ${t.name}`);
        });
        process.exit(1);
      }
    } else {
      // Get next topic automatically
      topicInfo = topicManager.getNextTopic();
    }

    console.log('\n========================================');
    console.log('Generating LinkedIn Post');
    console.log('========================================');
    console.log(`Topic: ${topicInfo.name}`);
    console.log(`Description: ${topicInfo.description}`);
    console.log('========================================\n');

    const postConfig: PostConfig = {
      topic: topicInfo.topic,
      length: config.post.length,
      tone: 'professional',
    };

    const generatedPost = await postGenerator.generatePost(topicInfo, postConfig);

    console.log('Generated Post:\n');
    console.log(generatedPost.content);
    console.log('\n' + generatedPost.hashtags.join(' '));
    console.log('\n========================================');
    console.log('Post generation completed!');
    console.log('========================================\n');

    // Save to file
    const fs = require('fs');
    const path = require('path');
    const outputDir = path.join(process.cwd(), 'generated-posts');

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const filename = `post-${Date.now()}.txt`;
    const filepath = path.join(outputDir, filename);

    const fullPost = postGenerator.formatPostForLinkedIn(generatedPost);
    fs.writeFileSync(filepath, fullPost);

    console.log(`Post saved to: ${filepath}\n`);
  } catch (error) {
    console.error('Error generating post:', error);
    process.exit(1);
  }
}

generatePost();
