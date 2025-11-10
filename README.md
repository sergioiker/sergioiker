# LinkedIn AI Post Agent

An intelligent agent that automatically generates and publishes daily LinkedIn posts about AI, technology, cybersecurity, and professional development topics using OpenAI's GPT models.

## Features

- **AI-Powered Content Generation**: Uses OpenAI GPT models to create engaging, professional LinkedIn posts
- **Topic Rotation**: Automatically cycles through 8 diverse topics to keep content fresh
- **Smart Scheduling**: Daily automated posting at your preferred time
- **LinkedIn Integration**: Direct publishing to LinkedIn via their API
- **Post History**: Tracks topics and published content to avoid repetition
- **Flexible Configuration**: Customizable post length, timing, and preferences
- **Manual Mode**: Generate and review posts before publishing
- **Testing Tools**: Built-in service testing and validation

## Topics Covered

The agent creates posts about:

1. **AI Fundamentals** - AI basics, machine learning, emerging AI technologies
2. **New Technologies** - Latest tech innovations and digital transformation
3. **Business Benefits** - How businesses can leverage AI for growth
4. **AI in the Workplace** - Practical AI applications for professionals
5. **AI Security Threats** - Protecting against malicious use of AI
6. **Cybersecurity** - Best practices and strategies for security
7. **Team Building** - Creating better work environments and culture
8. **AI at Home** - Personal and home applications of AI and tech

## Prerequisites

- Node.js 18+ and npm
- OpenAI API key
- LinkedIn API credentials (Access Token and Person URN)

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd linkedin-ai-post-agent
```

2. Install dependencies:
```bash
npm install
```

3. Create your environment configuration:
```bash
cp .env.example .env
```

4. Edit `.env` with your credentials:
```env
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4-turbo-preview

LINKEDIN_ACCESS_TOKEN=your_linkedin_access_token_here
LINKEDIN_PERSON_URN=your_linkedin_person_urn_here

SCHEDULE_ENABLED=true
SCHEDULE_TIME=09:00
SCHEDULE_TIMEZONE=America/New_York

POST_LENGTH=medium
DEBUG=false
```

## Getting LinkedIn API Credentials

### Step 1: Create a LinkedIn App

1. Go to [LinkedIn Developers](https://www.linkedin.com/developers/)
2. Click "Create App"
3. Fill in the required information
4. Under "Products", add "Share on LinkedIn" and "Sign In with LinkedIn"

### Step 2: Get Access Token

1. In your app settings, go to "Auth" tab
2. Note your Client ID and Client Secret
3. Add redirect URL: `http://localhost:3000/auth/linkedin/callback`
4. Generate an access token using OAuth 2.0 flow

For detailed instructions, see [LinkedIn's Authentication Guide](https://docs.microsoft.com/en-us/linkedin/shared/authentication/authentication)

### Step 3: Get Person URN

Your Person URN can be obtained by making a request to:
```bash
curl -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  https://api.linkedin.com/v2/me
```

The response will contain your `id` field, which is your Person URN in the format `urn:li:person:XXXXX`

## Usage

### Build the Project

```bash
npm run build
```

### Run the Scheduler

Start the daily scheduler (runs at configured time):
```bash
npm start
# or
npm start start
```

### Generate and Post Once

Generate and post immediately:
```bash
npm run dev run
```

### Generate Post Only (No Publishing)

Generate a post and save to file without publishing:
```bash
npm run generate
```

Optional: Specify a topic:
```bash
npm run generate ai_basics
npm run generate cybersecurity
```

### Interactive Posting

Generate a post and review before publishing:
```bash
npm run post
```

This will:
1. Generate a post
2. Show you a preview
3. Ask for confirmation before publishing

### Test Services

Test all services without posting:
```bash
npm run dev test
```

This will verify:
- Topic manager functionality
- LinkedIn API connection
- AI post generation

### Development Mode

Run in development mode with hot reload:
```bash
npm run dev
```

## Configuration Options

### Post Length

Set in `.env`:
- `short`: 150-200 words
- `medium`: 250-350 words (default)
- `long`: 400-500 words

### Schedule Configuration

```env
SCHEDULE_ENABLED=true          # Enable/disable automatic posting
SCHEDULE_TIME=09:00            # Time to post (24-hour format)
SCHEDULE_TIMEZONE=America/New_York  # Your timezone
```

### Debug Mode

```env
DEBUG=true
```

Enables verbose logging including:
- API requests and responses
- Generated prompts
- Post content before publishing

## Project Structure

```
linkedin-ai-post-agent/
├── src/
│   ├── config/
│   │   └── config.ts              # Configuration management
│   ├── services/
│   │   ├── topicManager.ts        # Topic selection and rotation
│   │   ├── postGenerator.ts       # AI-powered post generation
│   │   └── linkedinService.ts     # LinkedIn API integration
│   ├── scheduler/
│   │   └── dailyScheduler.ts      # Cron-based scheduling
│   ├── scripts/
│   │   ├── generatePost.ts        # Manual post generation
│   │   └── postToLinkedIn.ts      # Interactive posting
│   ├── types/
│   │   └── types.ts               # TypeScript type definitions
│   └── index.ts                   # Main entry point
├── data/
│   ├── topic-history.json         # Topic usage history
│   └── posts-log.json             # Published posts log
├── generated-posts/               # Saved post files
├── .env                           # Your configuration (not in git)
├── .env.example                   # Configuration template
├── package.json
├── tsconfig.json
└── README.md
```

## How It Works

### 1. Topic Selection

The `TopicManager` intelligently selects topics by:
- Tracking the last 7 days of topics used
- Avoiding recently used topics when possible
- Ensuring variety in content

### 2. Post Generation

The `PostGenerator`:
- Creates tailored prompts based on the selected topic
- Uses OpenAI's GPT models to generate engaging content
- Structures posts for LinkedIn's format
- Adds relevant hashtags automatically

### 3. Publishing

The `LinkedInService`:
- Connects to LinkedIn's API
- Publishes posts to your profile
- Logs all published content
- Handles errors gracefully

### 4. Scheduling

The `DailyScheduler`:
- Runs at your configured time each day
- Coordinates all services
- Provides logging and error handling

## Data Storage

The agent stores data locally:

- `data/topic-history.json`: Tracks which topics were used and when
- `data/posts-log.json`: Full log of all published posts
- `generated-posts/`: Text files of generated posts (when using manual generation)

All data files are automatically created and managed.

## Troubleshooting

### LinkedIn API Connection Fails

- Verify your access token is valid and not expired
- Check that your app has the correct permissions
- Ensure the Person URN format is correct (`urn:li:person:XXXXX`)

### OpenAI API Errors

- Verify your API key is valid
- Check your OpenAI account has available credits
- Ensure the model specified exists and you have access

### Post Generation Issues

- Enable debug mode: `DEBUG=true`
- Check the console output for detailed error messages
- Verify your .env file has all required fields

### Scheduling Not Working

- Verify `SCHEDULE_ENABLED=true` in .env
- Check the cron expression is valid
- Ensure the timezone is correct
- Check system time is accurate

## Best Practices

1. **Test First**: Always run `npm run dev test` before going live
2. **Review Content**: Use `npm run post` to review posts before automatic scheduling
3. **Monitor Logs**: Check the console output regularly
4. **Backup Data**: Keep backups of `data/` directory
5. **Rotate Topics**: The agent does this automatically, but review the history periodically
6. **Update Credentials**: Refresh your LinkedIn token before it expires (usually 60 days)

## Deployment

### Running on a Server

For production deployment, consider:

1. **Process Manager**: Use PM2 to keep the agent running
```bash
npm install -g pm2
pm2 start npm --name "linkedin-agent" -- start
pm2 save
pm2 startup
```

2. **Docker**: Create a Dockerfile for containerized deployment
3. **Cloud Hosting**: Deploy to AWS, Google Cloud, or Heroku
4. **Monitoring**: Set up alerts for failures

### Example PM2 Configuration

Create `ecosystem.config.js`:
```javascript
module.exports = {
  apps: [{
    name: 'linkedin-ai-agent',
    script: 'dist/index.js',
    args: 'start',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production'
    }
  }]
};
```

Then run:
```bash
pm2 start ecosystem.config.js
```

## Security Considerations

- **Never commit `.env`** file to version control
- Store credentials securely (use secret managers in production)
- Regularly rotate API keys and tokens
- Use environment-specific configurations
- Monitor API usage and costs

## Rate Limits

Be aware of API rate limits:

- **LinkedIn**: Check your app's rate limits in the developer console
- **OpenAI**: Depends on your plan (typically 3-60 requests per minute)

The agent makes:
- 1 OpenAI API call per post
- 1 LinkedIn API call per post
- Daily frequency is safe for all limits

## Customization

### Modify Topics

Edit `src/services/topicManager.ts` to add, remove, or modify topics.

### Change Post Style

Modify the prompt in `src/services/postGenerator.ts` to adjust:
- Tone and voice
- Structure and format
- Length and detail
- Hashtag strategy

### Adjust Scheduling

Edit `src/scheduler/dailyScheduler.ts` to:
- Change frequency (multiple times per day)
- Add conditional logic
- Implement more complex scheduling patterns

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues, questions, or suggestions:
- Open an issue on GitHub
- Check existing issues for solutions
- Review the troubleshooting section

## Changelog

### Version 1.0.0
- Initial release
- 8 topic categories
- OpenAI GPT-4 integration
- LinkedIn API integration
- Daily scheduling
- Manual and automatic modes
- Comprehensive logging

## Roadmap

Future enhancements planned:
- Web dashboard for monitoring
- Analytics and engagement tracking
- Multiple social media platforms
- A/B testing for post formats
- Image generation and attachment
- Comment monitoring and auto-response
- More topic categories
- Custom topic definitions via config

---

Made with by the LinkedIn AI Post Agent
