# LinkedIn AI Post Agent - Setup Guide

This guide will walk you through setting up the LinkedIn AI Post Agent from scratch.

## Prerequisites Checklist

Before you begin, ensure you have:

- [ ] Node.js 18 or higher installed
- [ ] npm or yarn package manager
- [ ] OpenAI account with API access
- [ ] LinkedIn account
- [ ] LinkedIn Developer account (free to create)

## Step 1: Install Node.js

If you don't have Node.js installed:

1. Visit [nodejs.org](https://nodejs.org/)
2. Download the LTS version
3. Install and verify:
```bash
node --version  # Should show v18.0.0 or higher
npm --version   # Should show 9.0.0 or higher
```

## Step 2: Get OpenAI API Key

1. Go to [platform.openai.com](https://platform.openai.com/)
2. Sign up or log in
3. Navigate to API Keys section
4. Click "Create new secret key"
5. Copy and save the key securely (you won't see it again!)
6. Add credits to your account if needed

**Note**: Keep your API key secure and never share it publicly.

## Step 3: Set Up LinkedIn Developer App

### Create a LinkedIn App

1. Go to [LinkedIn Developers](https://www.linkedin.com/developers/apps)
2. Click "Create app"
3. Fill in the required information:
   - **App name**: "LinkedIn AI Post Agent" (or your choice)
   - **LinkedIn Page**: Select or create a LinkedIn page
   - **Privacy policy URL**: Your website or use a placeholder
   - **App logo**: Upload any logo (can change later)
4. Check the agreement box and click "Create app"

### Request Access to Products

1. In your app dashboard, go to the "Products" tab
2. Request access to:
   - **Sign In with LinkedIn using OpenID Connect**
   - **Share on LinkedIn**
3. Wait for approval (usually instant for personal use)

### Configure App Settings

1. Go to the "Auth" tab
2. Under "OAuth 2.0 settings":
   - **Redirect URLs**: Add `http://localhost:3000/auth/linkedin/callback`
3. Note down:
   - **Client ID**
   - **Client Secret**

## Step 4: Get LinkedIn Access Token

### Option A: Using LinkedIn's Token Generator (Easiest)

1. In your app dashboard, go to "Auth" tab
2. Scroll down to "OAuth 2.0 tools"
3. Click "Generate token" under "Access token"
4. Copy the generated token

**Note**: These tokens expire after 60 days. You'll need to regenerate them.

### Option B: OAuth 2.0 Flow (Production)

For a production setup, implement the full OAuth 2.0 flow:

1. Direct users to:
```
https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id={your_client_id}&redirect_uri={your_redirect_uri}&scope=w_member_social
```

2. Exchange the authorization code for an access token:
```bash
curl -X POST https://www.linkedin.com/oauth/v2/accessToken \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=authorization_code" \
  -d "code={authorization_code}" \
  -d "client_id={your_client_id}" \
  -d "client_secret={your_client_secret}" \
  -d "redirect_uri={your_redirect_uri}"
```

## Step 5: Get Your LinkedIn Person URN

Once you have an access token:

```bash
curl -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  https://api.linkedin.com/v2/userinfo
```

Look for the `sub` field in the response. This is your Person URN.

Alternatively:
```bash
curl -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  https://api.linkedin.com/v2/me
```

The `id` field contains your Person URN.

## Step 6: Install the Agent

1. Clone or download the repository
```bash
git clone <repository-url>
cd linkedin-ai-post-agent
```

2. Install dependencies
```bash
npm install
```

3. Create environment file
```bash
cp .env.example .env
```

4. Edit `.env` file with your credentials:
```env
# OpenAI Configuration
OPENAI_API_KEY=sk-...your-key-here...
OPENAI_MODEL=gpt-4-turbo-preview

# LinkedIn Configuration
LINKEDIN_ACCESS_TOKEN=your-access-token-here
LINKEDIN_PERSON_URN=urn:li:person:XXXXX

# Scheduling
SCHEDULE_ENABLED=true
SCHEDULE_TIME=09:00
SCHEDULE_TIMEZONE=America/New_York

# Post Settings
POST_LENGTH=medium

# Debug
DEBUG=false
```

## Step 7: Test the Setup

Build the project:
```bash
npm run build
```

Test all services:
```bash
npm run dev test
```

You should see:
- ✓ Next topic selected
- ✓ LinkedIn API connection successful
- ✓ Post generated successfully

## Step 8: Generate Your First Post

Generate a test post without publishing:
```bash
npm run generate
```

This will:
- Select a topic
- Generate a post
- Save it to `generated-posts/`
- Display the content

Review the post to ensure quality.

## Step 9: Post to LinkedIn (Manual)

When ready, post interactively:
```bash
npm run post
```

This will:
- Generate a post
- Show you a preview
- Ask for confirmation
- Publish if confirmed

Check your LinkedIn profile to see the post!

## Step 10: Enable Automatic Posting

Once you're satisfied with the test posts:

1. Ensure `.env` has:
```env
SCHEDULE_ENABLED=true
SCHEDULE_TIME=09:00
SCHEDULE_TIMEZONE=America/New_York
```

2. Start the scheduler:
```bash
npm start
```

The agent will now post daily at your configured time!

## Running in Production

### Using PM2 (Recommended)

1. Install PM2 globally:
```bash
npm install -g pm2
```

2. Start the agent:
```bash
pm2 start npm --name "linkedin-agent" -- start
```

3. Configure PM2 to start on boot:
```bash
pm2 save
pm2 startup
```

4. Monitor the agent:
```bash
pm2 status
pm2 logs linkedin-agent
```

### Using Docker

Create `Dockerfile`:
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

CMD ["node", "dist/index.js", "start"]
```

Build and run:
```bash
docker build -t linkedin-ai-agent .
docker run -d --name linkedin-agent --env-file .env linkedin-ai-agent
```

## Troubleshooting

### "Missing required environment variables"

- Check that `.env` file exists
- Verify all required variables are set
- Ensure no extra spaces or quotes around values

### "LinkedIn API connection failed"

- Verify access token is valid
- Check token hasn't expired
- Ensure Person URN format is correct
- Verify app has "Share on LinkedIn" permission

### "OpenAI API error"

- Check API key is valid
- Verify account has credits
- Ensure model name is correct
- Check API rate limits

### "Post generation takes too long"

- Normal for GPT-4 (10-30 seconds)
- Consider using `gpt-3.5-turbo` for faster generation
- Check OpenAI status page for outages

### "Module not found" errors

- Run `npm install` again
- Delete `node_modules` and reinstall
- Check Node.js version compatibility

## Maintenance

### Weekly
- Check that posts are publishing correctly
- Review post quality and engagement

### Monthly
- Review topic distribution in `data/topic-history.json`
- Check LinkedIn token expiration date
- Monitor OpenAI API usage and costs

### As Needed
- Refresh LinkedIn access token (every 60 days)
- Adjust post length or topics based on performance
- Update OpenAI model version

## Getting Help

If you encounter issues:

1. Enable debug mode: `DEBUG=true` in `.env`
2. Check the console output for detailed errors
3. Review logs in `data/posts-log.json`
4. Consult the main README.md
5. Open an issue on GitHub

## Next Steps

Now that setup is complete:

1. Monitor the first week of posts
2. Adjust post length if needed
3. Review engagement metrics on LinkedIn
4. Customize topics in `src/services/topicManager.ts`
5. Adjust posting time if needed
6. Consider setting up monitoring and alerts

## Security Best Practices

- Never commit `.env` to version control
- Rotate API keys regularly
- Use a separate LinkedIn account for testing
- Monitor API usage for unexpected activity
- Keep dependencies updated: `npm audit`

---

Congratulations! Your LinkedIn AI Post Agent is now set up and ready to go! 🚀
