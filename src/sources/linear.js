const axios = require('axios');
const BugSource = require('./base');

class LinearSource extends BugSource {
  constructor(config) {
    super();
    this.teamId = config.linearTeamId || process.env.LINEAR_TEAM_ID;
    this.stack = config.stack;
    this.headers = {
      Authorization: process.env.LINEAR_API_KEY,
      'Content-Type': 'application/json',
    };
  }

  async getBugs() {
    const query = `
      query {
        issues(filter: {
          team: { id: { eq: "${this.teamId}" } }
          state: { name: { eq: "Todo" } }
          labels: { name: { containsIgnoreCase: "${this.stack}" } }
        }) {
          nodes {
            id
            title
            description
            state { name }
            labels { nodes { name } }
            attachments { nodes { url } }
          }
        }
      }
    `;

    const response = await axios.post(
      'https://api.linear.app/graphql',
      { query },
      { headers: this.headers }
    );

    const issues = response.data.data.issues.nodes;

    return issues.map((issue) => ({
      id: issue.id,
      description: `${issue.title}\n\n${issue.description || ''}`,
      screenshotBase64: null,
      screenshotUrl: issue.attachments?.nodes?.[0]?.url || null,
      origin: this.stack,
      status: issue.state.name,
      tabTitle: `Linear — ${issue.title}`,
    }));
  }

  async updateBugStatus(bug, newStatus) {
    // Get all workflow states
    const statesQuery = `
      query {
        workflowStates(filter: {
          team: { id: { eq: "${this.teamId}" } }
        }) {
          nodes { id name }
        }
      }
    `;

    const statesRes = await axios.post(
      'https://api.linear.app/graphql',
      { query: statesQuery },
      { headers: this.headers }
    );

    const states = statesRes.data.data.workflowStates.nodes;
    const targetState = states.find((s) =>
      s.name.toLowerCase().includes(newStatus.toLowerCase())
    );

    if (!targetState) {
      console.warn(`⚠️  State "${newStatus}" not found in Linear`);
      return;
    }

    const mutation = `
      mutation {
        issueUpdate(id: "${bug.id}", input: { stateId: "${targetState.id}" }) {
          success
        }
      }
    `;

    await axios.post(
      'https://api.linear.app/graphql',
      { query: mutation },
      { headers: this.headers }
    );

    console.log(`📝 Updated Linear issue ${bug.id} to "${newStatus}"`);
  }
}

module.exports = LinearSource;