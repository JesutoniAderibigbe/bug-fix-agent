const inquirer = require('inquirer');
const generator = require('./generator');

module.exports = async function wizard() {
  console.log('Welcome! Let\'s set up your bug fix agent.\n');

  const answers = await inquirer.prompt([
    {
      type: 'list',
      name: 'docSource',
      message: 'Where are your bug reports stored?',
      choices: [
        'Google Docs',
        'Notion',
        'Jira',
        'Trello',
      ],
    },
    {
      type: 'list',
      name: 'aiProvider',
      message: 'Which AI provider do you want to use?',
      choices: [
        'Claude (Anthropic)',
        'Gemini (Free)',
      ],
    },
    {
      type: 'list',
      name: 'stack',
      message: 'What is your tech stack?',
      choices: [
        'Flutter/Dart',
        'React',
        'Vue',
        'Node.js',
        'Python',
        'Go',
        'Java/Spring',
        'Ruby on Rails',
      ],
    },

    // Google Docs questions
    {
      type: 'input',
      name: 'googleDocId',
      message: 'Google Doc ID (from the URL — the long string between /d/ and /edit):',
      when: (a) => a.docSource === 'Google Docs',
      validate: (val) => val.length > 0 ? true : 'Doc ID is required',
    },

    // Notion questions
    {
      type: 'input',
      name: 'notionDatabaseId',
      message: 'Notion Database ID:',
      when: (a) => a.docSource === 'Notion',
      validate: (val) => val.length > 0 ? true : 'Database ID is required',
    },

    // Jira questions
    {
      type: 'input',
      name: 'jiraBaseUrl',
      message: 'Jira base URL (e.g. https://yourcompany.atlassian.net):',
      when: (a) => a.docSource === 'Jira',
      validate: (val) => val.length > 0 ? true : 'Jira URL is required',
    },
    {
      type: 'input',
      name: 'jiraProjectKey',
      message: 'Jira project key (e.g. DOJ):',
      when: (a) => a.docSource === 'Jira',
      validate: (val) => val.length > 0 ? true : 'Project key is required',
    },

    // Trello questions
    {
      type: 'input',
      name: 'trelloBoardId',
      message: 'Trello Board ID:',
      when: (a) => a.docSource === 'Trello',
      validate: (val) => val.length > 0 ? true : 'Board ID is required',
    },

    // GitHub questions
    {
      type: 'input',
      name: 'githubOwner',
      message: 'GitHub owner (your username or organisation name):',
      validate: (val) => val.length > 0 ? true : 'GitHub owner is required',
    },
    {
      type: 'input',
      name: 'githubRepo',
      message: 'GitHub repository name:',
      validate: (val) => val.length > 0 ? true : 'Repo name is required',
    },
    {
      type: 'input',
      name: 'baseBranch',
      message: 'Base branch for PRs:',
      default: 'main',
    },
    {
      type: 'list',
      name: 'schedule',
      message: 'How often should the agent scan for bugs?',
      choices: [
        'Every 1 hour',
        'Every 6 hours',
        'Every 12 hours',
        'Every 24 hours',
      ],
      default: 'Every 6 hours',
    },
    {
      type: 'input',
      name: 'projectPath',
      message: 'Full path to your project on this machine (leave blank for cloud only):',
      default: '',
    },
  ]);

  await generator.generate(answers);
};