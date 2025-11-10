import OpenAI from 'openai';
import { PostConfig, GeneratedPost, TopicInfo } from '../types/types';
import { config } from '../config/config';

export class PostGenerator {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey,
    });
  }

  private getWordCount(length: 'short' | 'medium' | 'long'): string {
    switch (length) {
      case 'short':
        return '150-200 words';
      case 'medium':
        return '250-350 words';
      case 'long':
        return '400-500 words';
      default:
        return '250-350 words';
    }
  }

  private buildPrompt(topicInfo: TopicInfo, postConfig: PostConfig): string {
    const wordCount = this.getWordCount(postConfig.length);

    return `You are a professional LinkedIn content creator specializing in technology and business topics.

Create an engaging LinkedIn post about: ${topicInfo.name}

Topic Description: ${topicInfo.description}

Key Focus Areas:
${topicInfo.keywords.map((kw) => `- ${kw}`).join('\n')}

Requirements:
1. Length: ${wordCount}
2. Tone: Professional yet conversational, engaging and insightful
3. Structure:
   - Start with a compelling hook or question
   - Provide valuable insights or actionable advice
   - Include a real-world example or scenario when possible
   - End with a call-to-action or thought-provoking question
4. Use line breaks for readability (LinkedIn format)
5. Make it authentic and avoid overly promotional language
6. Include relevant emojis sparingly (1-3 total) for visual appeal
7. Focus on providing genuine value to professionals

DO NOT include hashtags in the main content - they will be added separately.
DO NOT use phrases like "In conclusion" or "To summarize".
Write in first person or use "we" when appropriate to create connection.

Generate only the post content, nothing else.`;
  }

  private generateHashtags(topicInfo: TopicInfo): string[] {
    const baseHashtags = ['#AI', '#Technology', '#Innovation'];

    const topicSpecificHashtags: { [key: string]: string[] } = {
      ai_basics: ['#ArtificialIntelligence', '#MachineLearning', '#AIEducation'],
      new_technologies: ['#TechTrends', '#DigitalTransformation', '#FutureTech'],
      business_benefits: ['#BusinessStrategy', '#DigitalBusiness', '#TechROI'],
      ai_in_jobs: ['#FutureOfWork', '#Productivity', '#CareerDevelopment'],
      ai_security_threats: ['#CyberThreats', '#AISecurityy', '#ThreatIntelligence'],
      cybersecurity: ['#Cybersecurity', '#InfoSec', '#DataProtection'],
      team_environment: ['#Leadership', '#TeamWork', '#WorkplaceCulture'],
      ai_at_home: ['#SmartHome', '#LifeHacks', '#PersonalTech'],
    };

    const specificTags = topicSpecificHashtags[topicInfo.topic] || [];

    // Combine and limit to 5-7 hashtags
    const allTags = [...baseHashtags, ...specificTags];
    return allTags.slice(0, 7);
  }

  public async generatePost(
    topicInfo: TopicInfo,
    postConfig: PostConfig
  ): Promise<GeneratedPost> {
    try {
      const prompt = this.buildPrompt(topicInfo, postConfig);

      if (config.debug) {
        console.log('\n=== Generating Post ===');
        console.log('Topic:', topicInfo.name);
        console.log('Length:', postConfig.length);
        console.log('\nPrompt:', prompt);
      }

      const completion = await this.openai.chat.completions.create({
        model: config.openai.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert LinkedIn content creator who writes engaging, professional posts about technology, AI, cybersecurity, and business topics.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.8,
        max_tokens: 1000,
      });

      const content = completion.choices[0]?.message?.content?.trim() || '';

      if (!content) {
        throw new Error('No content generated from OpenAI');
      }

      const hashtags = this.generateHashtags(topicInfo);

      const generatedPost: GeneratedPost = {
        content,
        topic: topicInfo.topic,
        hashtags,
        generatedAt: new Date(),
      };

      if (config.debug) {
        console.log('\n=== Generated Post ===');
        console.log(content);
        console.log('\nHashtags:', hashtags.join(' '));
        console.log('======================\n');
      }

      return generatedPost;
    } catch (error) {
      console.error('Error generating post:', error);
      throw new Error(`Failed to generate post: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  public formatPostForLinkedIn(post: GeneratedPost): string {
    return `${post.content}\n\n${post.hashtags.join(' ')}`;
  }
}
