#!/usr/bin/env node

import { DailyScheduler } from './scheduler/dailyScheduler';

const args = process.argv.slice(2);
const command = args[0];

const scheduler = new DailyScheduler();

async function main() {
  try {
    switch (command) {
      case 'start':
        // Start the scheduler
        scheduler.start();
        break;

      case 'run':
        // Run once immediately
        console.log('Running post generation once...\n');
        await scheduler.runOnce();
        process.exit(0);
        break;

      case 'test':
        // Test all services
        await scheduler.testServices();
        process.exit(0);
        break;

      case 'help':
      case '--help':
      case '-h':
        printHelp();
        process.exit(0);
        break;

      default:
        if (!command) {
          console.log('No command specified. Starting scheduler...\n');
          scheduler.start();
        } else {
          console.error(`Unknown command: ${command}`);
          printHelp();
          process.exit(1);
        }
    }
  } catch (error) {
    console.error('Fatal error:', error);
    process.exit(1);
  }
}

function printHelp() {
  console.log(`
LinkedIn AI Post Agent
======================

Usage: npm start [command]

Commands:
  start     Start the daily scheduler (default)
  run       Generate and post once immediately
  test      Test all services without posting
  help      Show this help message

Examples:
  npm start              # Start the scheduler
  npm run dev run        # Generate and post once
  npm run dev test       # Test services

Environment Variables:
  See .env.example for required configuration
  `);
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\nShutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\nShutting down gracefully...');
  process.exit(0);
});

main();
