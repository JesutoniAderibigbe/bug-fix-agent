const { Octokit } = require('@octokit/rest');
const BugSource = require('./base');

class GitHubIssuesSource extends BugSource {
  constructor(config) {
    super();
    this.owner = config.githubOwner || process.env.GITHUB_OWNER;
    this.repo = config.githubRepo || process.env.GITHUB_REPO;
    this.stack = config.stack;
    this.octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
  }

  async getBugs() {
    const { data: issues } = await this.octokit.issues.listForRepo({
      owner: this.owner,
      repo: this.repo,
      state: 'open',
      labels: `bug,${this.stack}`,
    });

    return issues.map((issue) => {
      const screenshotMatch = issue.body?.match(
        /!\[.*?\]\((https?:\/\/[^\)]+)\)/
      );
      const screenshotUrl = screenshotMatch ? screenshotMatch[1] : null;

      return {
        id: issue.number,
        description: `${issue.title}\n\n${issue.body || ''}`,
        screenshotBase64: null,
        screenshotUrl,
        origin: this.stack,
        status: 'open',
        tabTitle: `GitHub Issue #${issue.number}`,
      };
    });
  }

  async updateBugStatus(bug, newStatus) {
    if (newStatus.toLowerCase().includes('done')) {
      // Close the issue and add a comment with PR link
      await this.octokit.issues.update({
        owner: this.owner,
        repo: this.repo,
        issue_number: bug.id,
        state: 'closed',
      });

      await this.octokit.issues.createComment({
        owner: this.owner,
        repo: this.repo,
        issue_number: bug.id,
        body: `🤖 bug-fix-agent: ${newStatus}`,
      });
    } else {
      // Add a comment for other status updates
      await this.octokit.issues.createComment({
        owner: this.owner,
        repo: this.repo,
        issue_number: bug.id,
        body: `🤖 bug-fix-agent: ${newStatus}`,
      });
    }

    console.log(`📝 Updated GitHub issue #${bug.id} — ${newStatus}`);
  }
}

module.exports = GitHubIssuesSource;