const fs = require('fs');
const path = require('path');

const cronMap = {
  'Every 1 hour': '0 * * * *',
  'Every 6 hours': '0 */6 * * *',
  'Every 12 hours': '0 */12 * * *',
  'Every 24 hours': '0 9 * * *',
};

module.exports = {
  async generate(answers) {
    console.log('\n🔧 Generating your config files...\n');

    // 1. Create .bug-agent-config.json
    const config = {
      docSource: answers.docSource,
      aiProvider: answers.aiProvider,
      stack: answers.stack,
      googleDocId: answers.googleDocId || '',
      notionDatabaseId: answers.notionDatabaseId || '',
      jiraBaseUrl: answers.jiraBaseUrl || '',
      jiraProjectKey: answers.jiraProjectKey || '',
      trelloBoardId: answers.trelloBoardId || '',
      linearTeamId: answers.linearTeamId || '',
      asanaProjectId: answers.asanaProjectId || '',
      githubOwner: answers.githubOwner,
      githubRepo: answers.githubRepo,
      baseBranch: answers.baseBranch,
      schedule: cronMap[answers.schedule],
      projectPath: answers.projectPath || '',
    };

    fs.writeFileSync(
      '.bug-agent-config.json',
      JSON.stringify(config, null, 2)
    );
    console.log('✅ Created .bug-agent-config.json');

    // 2. Create .env.example
    const envLines = buildEnvExample(answers);
    fs.writeFileSync('.env.example', envLines);
    console.log('✅ Created .env.example');

    // 3. Create GitHub Actions workflow
    const workflow = buildWorkflow(config, answers);
    fs.mkdirSync('.github/workflows', { recursive: true });
    fs.writeFileSync('.github/workflows/bug-agent.yml', workflow);
    console.log('✅ Created .github/workflows/bug-agent.yml');

    // 4. Create stack-specific guide file
    if (answers.aiProvider === 'Claude (Anthropic)') {
      buildClaudeMd(answers.stack);
    } else {
      buildAgentMd(answers.stack);
    }

    // 5. Print next steps
    printNextSteps(answers);
  },
};

function buildEnvExample(answers) {
  const lines = ['# Bug Fix Agent — Environment Variables\n'];

  lines.push('# GitHub');
  lines.push('GITHUB_TOKEN=your_github_personal_access_token\n');

  if (answers.aiProvider === 'Claude (Anthropic)') {
    lines.push('# Anthropic');
    lines.push('ANTHROPIC_API_KEY=your_anthropic_api_key\n');
  }

  if (answers.aiProvider === 'Gemini (Free)') {
    lines.push('# Google Gemini (free at aistudio.google.com)');
    lines.push('GEMINI_API_KEY=your_gemini_api_key\n');
  }

  if (answers.docSource === 'Google Docs') {
    lines.push('# Google Docs');
    lines.push('GOOGLE_DOC_ID=your_google_doc_id');
    lines.push('GOOGLE_SERVICE_ACCOUNT_JSON=paste_your_service_account_json_here\n');
  }

  if (answers.docSource === 'Notion') {
    lines.push('# Notion');
    lines.push('NOTION_API_KEY=your_notion_integration_token');
    lines.push('NOTION_DATABASE_ID=your_notion_database_id\n');
  }

  if (answers.docSource === 'Jira') {
    lines.push('# Jira');
    lines.push('JIRA_EMAIL=your_jira_email');
    lines.push('JIRA_API_TOKEN=your_jira_api_token');
    lines.push('JIRA_BASE_URL=https://yourcompany.atlassian.net');
    lines.push('JIRA_PROJECT_KEY=your_project_key\n');
  }

  if (answers.docSource === 'Trello') {
    lines.push('# Trello');
    lines.push('TRELLO_API_KEY=your_trello_api_key');
    lines.push('TRELLO_TOKEN=your_trello_token');
    lines.push('TRELLO_BOARD_ID=your_trello_board_id\n');
  }

  if (answers.docSource === 'Linear') {
    lines.push('# Linear');
    lines.push('LINEAR_API_KEY=your_linear_api_key');
    lines.push('LINEAR_TEAM_ID=your_linear_team_id\n');
  }

  if (answers.docSource === 'GitHub Issues') {
    lines.push('# GitHub Issues (uses same GITHUB_TOKEN above)');
    lines.push('GITHUB_OWNER=your_github_owner');
    lines.push('GITHUB_REPO=your_github_repo\n');
  }

  if (answers.docSource === 'Asana') {
    lines.push('# Asana');
    lines.push('ASANA_ACCESS_TOKEN=your_asana_access_token');
    lines.push('ASANA_PROJECT_ID=your_asana_project_id\n');
  }

  if (answers.projectPath) {
    lines.push('# Local project path');
    lines.push(`PROJECT_PATH=${answers.projectPath}\n`);
  }

  return lines.join('\n');
}

function buildWorkflow(config, answers) {
  const envBlock = buildWorkflowEnv(answers);
  const installClaudeCode = answers.aiProvider === 'Claude (Anthropic)'
    ? `
      - name: Install Claude Code
        run: npm install -g @anthropic-ai/claude-code
`
    : '';

  return `name: Bug Fix Agent

on:
  schedule:
    - cron: '${config.schedule}'
  workflow_dispatch:

jobs:
  fix-bugs:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout agent
        uses: actions/checkout@v4

      - name: Checkout target repo
        uses: actions/checkout@v4
        with:
          repository: ${config.githubOwner}/${config.githubRepo}
          token: \${{ secrets.GH_TOKEN }}
          ref: ${config.baseBranch}
          path: target-repo

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install dependencies
        run: npm install
${installClaudeCode}
      - name: Run bug fix agent
        env:
${envBlock}
          GITHUB_TOKEN: \${{ secrets.GH_TOKEN }}
          GITHUB_OWNER: ${config.githubOwner}
          GITHUB_REPO: ${config.githubRepo}
          GITHUB_BASE_BRANCH: ${config.baseBranch}
          PROJECT_PATH: \${{ github.workspace }}/target-repo
          DOC_SOURCE: ${config.docSource}
          AI_PROVIDER: ${config.aiProvider}
          STACK: ${config.stack}
        run: node src/agent/index.js
`;
}

function buildWorkflowEnv(answers) {
  const lines = [];

  if (answers.aiProvider === 'Claude (Anthropic)') {
    lines.push("          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}");
  }
  if (answers.aiProvider === 'Gemini (Free)') {
    lines.push("          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}");
  }
  if (answers.docSource === 'Google Docs') {
    lines.push("          GOOGLE_DOC_ID: ${{ secrets.GOOGLE_DOC_ID }}");
    lines.push("          GOOGLE_SERVICE_ACCOUNT_JSON: ${{ secrets.GOOGLE_SERVICE_ACCOUNT_JSON }}");
  }
  if (answers.docSource === 'Notion') {
    lines.push("          NOTION_API_KEY: ${{ secrets.NOTION_API_KEY }}");
    lines.push("          NOTION_DATABASE_ID: ${{ secrets.NOTION_DATABASE_ID }}");
  }
  if (answers.docSource === 'Jira') {
    lines.push("          JIRA_EMAIL: ${{ secrets.JIRA_EMAIL }}");
    lines.push("          JIRA_API_TOKEN: ${{ secrets.JIRA_API_TOKEN }}");
    lines.push("          JIRA_BASE_URL: ${{ secrets.JIRA_BASE_URL }}");
    lines.push("          JIRA_PROJECT_KEY: ${{ secrets.JIRA_PROJECT_KEY }}");
  }
  if (answers.docSource === 'Trello') {
    lines.push("          TRELLO_API_KEY: ${{ secrets.TRELLO_API_KEY }}");
    lines.push("          TRELLO_TOKEN: ${{ secrets.TRELLO_TOKEN }}");
    lines.push("          TRELLO_BOARD_ID: ${{ secrets.TRELLO_BOARD_ID }}");
  }
  if (answers.docSource === 'Linear') {
    lines.push("          LINEAR_API_KEY: ${{ secrets.LINEAR_API_KEY }}");
    lines.push("          LINEAR_TEAM_ID: ${{ secrets.LINEAR_TEAM_ID }}");
  }
  if (answers.docSource === 'GitHub Issues') {
    lines.push("          GITHUB_OWNER: ${{ secrets.GITHUB_OWNER }}");
    lines.push("          GITHUB_REPO: ${{ secrets.GITHUB_REPO }}");
  }
  if (answers.docSource === 'Asana') {
    lines.push("          ASANA_ACCESS_TOKEN: ${{ secrets.ASANA_ACCESS_TOKEN }}");
    lines.push("          ASANA_PROJECT_ID: ${{ secrets.ASANA_PROJECT_ID }}");
  }

  return lines.join('\n');
}

function buildClaudeMd(stack) {
  const isFlutter = stack.toLowerCase().includes('flutter');

  const content = `# CLAUDE.md — Project Guide for Bug Fix Agent

## Architecture
[Describe your folder structure here]

${isFlutter ? `lib/
  features/
    auth/
      data/
      domain/
      presentation/
  core/
    router/
    theme/
    widgets/` : `src/
  components/
  pages/
  services/
  utils/`}

## State management
[e.g. ${isFlutter ? 'flutter_bloc, riverpod, provider' : 'redux, zustand, pinia, context'}]

## Navigation
[e.g. ${isFlutter ? 'GoRouter, AutoRoute' : 'React Router, Vue Router'}]

## Rules
- Follow existing patterns
- Only change what is needed for the bug
${isFlutter ? '- Never use setState in screens\n- All API calls go through repository pattern' : '- Never modify shared components without checking usage\n- All API calls go through service layer'}
`;

  fs.writeFileSync('CLAUDE.md', content);
  console.log('✅ Created CLAUDE.md — fill this in with your project architecture!');
}

function buildAgentMd(stack) {
  const isFlutter = stack.toLowerCase().includes('flutter');

  const content = `# AGENT.md — Project Context for AI Bug Fixes

## Tech stack
${stack}

## Project structure
[Describe your folder structure here]

${isFlutter ? `lib/
  features/
    auth/
      data/
      domain/
      presentation/
  core/
    router/
    theme/
    widgets/` : `src/
  components/
  pages/
  services/
  utils/`}

## State management
[e.g. ${isFlutter ? 'flutter_bloc, riverpod, provider' : 'redux, zustand, pinia, context'}]

## Navigation
[e.g. ${isFlutter ? 'GoRouter, AutoRoute' : 'React Router, Vue Router'}]

## Key dependencies
[List your main packages here]

## Naming conventions
[e.g. snake_case for files, PascalCase for classes]

## Architecture rules
- Follow existing patterns exactly
- Only change what is needed for the bug
- Do not add new packages without asking
${isFlutter ? '- Never use setState in screens\n- All API calls go through repository pattern' : '- Never modify shared components without checking usage\n- All API calls go through service layer'}

## Common file locations
- Screens/Pages: [e.g. ${isFlutter ? 'lib/features/*/presentation/screens/' : 'src/pages/'}]
- Widgets/Components: [e.g. ${isFlutter ? 'lib/core/widgets/' : 'src/components/'}]
- Services: [e.g. ${isFlutter ? 'lib/features/*/data/services/' : 'src/services/'}]
- Models: [e.g. ${isFlutter ? 'lib/features/*/data/models/' : 'src/models/'}]
`;

  fs.writeFileSync('AGENT.md', content);
  console.log('✅ Created AGENT.md — fill this in with your project details for better Gemini fixes!');
}

function printNextSteps(answers) {
  console.log('\n🎉 Setup complete! Here\'s what to do next:\n');

  console.log('1. Copy .env.example to .env and fill in your credentials:');
  console.log('   cp .env.example .env\n');

  if (answers.aiProvider === 'Claude (Anthropic)') {
    console.log('2. Fill in CLAUDE.md with your project architecture details\n');
  } else {
    console.log('2. Fill in AGENT.md with your project architecture details');
    console.log('   The more detail you add, the better Gemini\'s fixes will be\n');
  }

  console.log('3. Add these secrets to your GitHub repo:');
  console.log('   → Go to your repo → Settings → Secrets and variables → Actions\n');

  console.log('4. Test it locally first:');
  console.log('   node src/agent/index.js\n');

  console.log('5. Push to GitHub and it runs automatically on schedule!');
  console.log('   git add .');
  console.log('   git commit -m "add bug fix agent"');
  console.log('   git push\n');

  console.log('📖 Full docs: https://github.com/JesutoniAderibigbe/bug-fix-agent\n');
}