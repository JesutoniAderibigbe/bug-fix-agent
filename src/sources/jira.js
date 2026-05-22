const axios = require('axios');
const BugSource = require('./base');

class JiraSource extends BugSource {
  constructor(config) {
    super();
    this.baseUrl = config.jiraBaseUrl || process.env.JIRA_BASE_URL;
    this.projectKey = config.jiraProjectKey || process.env.JIRA_PROJECT_KEY;
    this.stack = config.stack;
    this.auth = {
      username: process.env.JIRA_EMAIL,
      password: process.env.JIRA_API_TOKEN,
    };
  }

  async getBugs() {
    const jql = `project = ${this.projectKey} AND status = "To Do" AND labels = "${this.stack}" ORDER BY created DESC`;

    const response = await axios.get(
      `${this.baseUrl}/rest/api/3/search`,
      {
        params: { jql, maxResults: 50 },
        auth: this.auth,
      }
    );

    return response.data.issues.map((issue) => ({
      id: issue.id,
      issueKey: issue.key,
      description: `${issue.fields.summary}\n\n${issue.fields.description?.content
        ?.map((block) => block.content?.map((c) => c.text).join(''))
        .join('\n') || ''}`,
      screenshotBase64: null,
      origin: this.stack,
      status: issue.fields.status.name,
      tabTitle: `Jira — ${issue.key}`,
    }));
  }

  async updateBugStatus(bug, newStatus) {
    // Get available transitions
    const transitionsRes = await axios.get(
      `${this.baseUrl}/rest/api/3/issue/${bug.issueKey}/transitions`,
      { auth: this.auth }
    );

    const transition = transitionsRes.data.transitions.find(
      (t) => t.name.toLowerCase() === newStatus.toLowerCase()
    );

    if (!transition) {
      console.warn(`⚠️  Transition "${newStatus}" not found in Jira for ${bug.issueKey}`);
      return;
    }

    await axios.post(
      `${this.baseUrl}/rest/api/3/issue/${bug.issueKey}/transitions`,
      { transition: { id: transition.id } },
      { auth: this.auth }
    );

    console.log(`📝 Updated Jira issue ${bug.issueKey} to "${newStatus}"`);
  }
}

module.exports = JiraSource;