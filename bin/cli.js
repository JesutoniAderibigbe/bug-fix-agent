#!/usr/bin/env node

const { program } = require('commander');
const packageJson = require('../package.json');

console.log(`
╔══════════════════════════════════════╗
║          🤖 Bug Fix Agent            ║
║   Automate bug fixes with AI         ║
╚══════════════════════════════════════╝
`);

program
  .name('bug-fix-agent')
  .description('Automatically fix bugs from your doc sources using AI and open PRs')
  .version(packageJson.version);

program
  .command('init')
  .description('Set up bug-fix-agent for your project')
  .action(() => require('../src/init/wizard')());

program
  .command('run')
  .description('Run the agent manually')
  .action(() => require('../src/agent/index')());

program
  .command('sources')
  .description('List all supported bug sources')
  .action(() => {
    console.log('\n📋 Supported bug sources:');
    console.log('  ✅ Google Docs');
    console.log('  ✅ Notion');
    console.log('  ✅ Jira');
    console.log('  ✅ Trello');
  });

program
  .command('providers')
  .description('List all supported AI providers')
  .action(() => {
    console.log('\n🤖 Supported AI providers:');
    console.log('  ✅ Claude (Anthropic)');
    console.log('  ✅ Gemini (Google — Free tier available)');
  });

program.parse(process.argv);