# Quick Start Guide

Get the LinkedIn AI Post Agent running in 5 minutes!

## 1. Install Dependencies

```bash
npm install
```

## 2. Configure Environment

Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` and add your credentials:
```env
OPENAI_API_KEY=your_openai_key
LINKEDIN_ACCESS_TOKEN=your_linkedin_token
LINKEDIN_PERSON_URN=your_person_urn
```

## 3. Build the Project

```bash
npm run build
```

## 4. Test the Setup

```bash
npm run dev test
```

You should see green checkmarks indicating all services are working.

## 5. Generate a Test Post

```bash
npm run generate
```

This creates a post and saves it to `generated-posts/` without publishing.

## 6. Post to LinkedIn

When ready to post:

```bash
npm run post
```

Review the generated post and confirm to publish.

## 7. Enable Automatic Posting

Start the scheduler for daily automatic posts:

```bash
npm start
```

## Commands Cheat Sheet

| Command | Description |
|---------|-------------|
| `npm start` | Start daily scheduler |
| `npm run dev run` | Generate and post once |
| `npm run generate` | Generate post (no publishing) |
| `npm run post` | Interactive post with preview |
| `npm run dev test` | Test all services |
| `npm run build` | Build TypeScript |

## Need Help?

- **Full setup guide**: See [SETUP_GUIDE.md](SETUP_GUIDE.md)
- **Detailed documentation**: See [README.md](README.md)
- **Issues**: Open a GitHub issue

## Topics Available

Posts rotate through these topics:
- AI Fundamentals
- New Technologies
- Business Benefits of AI
- AI in the Workplace
- AI Security Threats
- Cybersecurity Best Practices
- Team Building & Culture
- AI & Tech at Home

## Customization

Adjust post length in `.env`:
```env
POST_LENGTH=short   # 150-200 words
POST_LENGTH=medium  # 250-350 words (default)
POST_LENGTH=long    # 400-500 words
```

Schedule time:
```env
SCHEDULE_TIME=09:00
SCHEDULE_TIMEZONE=America/New_York
```

---

That's it! You're ready to automate your LinkedIn presence! 🚀
