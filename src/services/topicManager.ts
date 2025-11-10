import { PostTopic, TopicInfo } from '../types/types';
import * as fs from 'fs';
import * as path from 'path';

export class TopicManager {
  private topics: TopicInfo[] = [
    {
      topic: PostTopic.AI_BASICS,
      name: 'AI Fundamentals',
      description: 'Educational content about AI basics, machine learning, and emerging AI technologies',
      keywords: ['artificial intelligence', 'machine learning', 'deep learning', 'neural networks', 'AI trends', 'generative AI'],
    },
    {
      topic: PostTopic.NEW_TECHNOLOGIES,
      name: 'Emerging Technologies',
      description: 'Latest technological innovations and their impact on various industries',
      keywords: ['innovation', 'technology trends', 'digital transformation', 'tech stack', 'cloud computing', 'IoT'],
    },
    {
      topic: PostTopic.BUSINESS_BENEFITS,
      name: 'Business Benefits of AI',
      description: 'How businesses can leverage AI and new technologies for growth and efficiency',
      keywords: ['business transformation', 'ROI', 'efficiency', 'automation', 'competitive advantage', 'digital strategy'],
    },
    {
      topic: PostTopic.AI_IN_JOBS,
      name: 'AI in the Workplace',
      description: 'Practical applications of AI in various professional roles and industries',
      keywords: ['productivity', 'workflow automation', 'AI tools', 'professional development', 'skills', 'career growth'],
    },
    {
      topic: PostTopic.AI_SECURITY_THREATS,
      name: 'AI Security Threats',
      description: 'Understanding and protecting against malicious use of AI by bad actors',
      keywords: ['AI threats', 'deepfakes', 'social engineering', 'AI-powered attacks', 'threat intelligence', 'security awareness'],
    },
    {
      topic: PostTopic.CYBERSECURITY,
      name: 'Cybersecurity Best Practices',
      description: 'Essential cybersecurity practices and strategies for individuals and organizations',
      keywords: ['cybersecurity', 'data protection', 'security best practices', 'risk management', 'compliance', 'zero trust'],
    },
    {
      topic: PostTopic.TEAM_ENVIRONMENT,
      name: 'Team Building & Culture',
      description: 'Creating positive, productive team environments and workplace culture',
      keywords: ['team building', 'collaboration', 'workplace culture', 'leadership', 'employee engagement', 'remote work'],
    },
    {
      topic: PostTopic.AI_AT_HOME,
      name: 'AI & Tech at Home',
      description: 'Practical applications of AI and technology for personal and home use',
      keywords: ['smart home', 'personal productivity', 'home automation', 'AI assistants', 'life hacks', 'work-life balance'],
    },
  ];

  private historyFile = path.join(process.cwd(), 'data', 'topic-history.json');
  private history: { topic: PostTopic; date: string }[] = [];

  constructor() {
    this.loadHistory();
  }

  private loadHistory(): void {
    try {
      const dir = path.dirname(this.historyFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      if (fs.existsSync(this.historyFile)) {
        const data = fs.readFileSync(this.historyFile, 'utf-8');
        this.history = JSON.parse(data);
      }
    } catch (error) {
      console.warn('Could not load topic history, starting fresh:', error);
      this.history = [];
    }
  }

  private saveHistory(): void {
    try {
      const dir = path.dirname(this.historyFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.historyFile, JSON.stringify(this.history, null, 2));
    } catch (error) {
      console.error('Could not save topic history:', error);
    }
  }

  public getNextTopic(): TopicInfo {
    // Get topics from the last 7 days
    const recentTopics = this.history
      .slice(-7)
      .map((entry) => entry.topic);

    // Find topics that haven't been used recently
    const availableTopics = this.topics.filter(
      (topic) => !recentTopics.includes(topic.topic)
    );

    let selectedTopic: TopicInfo;

    if (availableTopics.length > 0) {
      // Randomly select from available topics
      selectedTopic = availableTopics[Math.floor(Math.random() * availableTopics.length)];
    } else {
      // If all topics have been used, select randomly
      selectedTopic = this.topics[Math.floor(Math.random() * this.topics.length)];
    }

    // Record the selection
    this.history.push({
      topic: selectedTopic.topic,
      date: new Date().toISOString(),
    });

    this.saveHistory();
    return selectedTopic;
  }

  public getTopicByType(topic: PostTopic): TopicInfo | undefined {
    return this.topics.find((t) => t.topic === topic);
  }

  public getAllTopics(): TopicInfo[] {
    return this.topics;
  }

  public getHistory(days: number = 30): { topic: PostTopic; date: string }[] {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return this.history.filter(
      (entry) => new Date(entry.date) >= cutoffDate
    );
  }
}
