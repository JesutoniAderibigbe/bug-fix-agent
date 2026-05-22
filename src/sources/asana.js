const axios = require('axios');
const BugSource = require('./base');

class AsanaSource extends BugSource {
  constructor(config) {
    super();
    this.projectId = config.asanaProjectId || process.env.ASANA_PROJECT_ID;
    this.stack = config.stack;
    this.headers = {
      Authorization: `Bearer ${process.env.ASANA_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    };
  }

  async getBugs() {
    const response = await axios.get(
      `https://app.asana.com/api/1.0/projects/${this.projectId}/tasks`,
      {
        headers: this.headers,
        params: {
          opt_fields: 'name,notes,completed,assignee_status,tags.name,attachments',
        },
      }
    );

    const tasks = response.data.data;

    return tasks
      .filter((task) => {
        const isNotCompleted = !task.completed;
        const isTargetStack = task.tags?.some((tag) =>
          tag.name.toLowerCase().includes(this.stack.toLowerCase())
        );
        const isNotStarted = task.assignee_status === 'upcoming' ||
          task.assignee_status === 'inbox';
        return isNotCompleted && isTargetStack && isNotStarted;
      })
      .map((task) => ({
        id: task.gid,
        description: `${task.name}\n\n${task.notes || ''}`,
        screenshotBase64: null,
        screenshotUrl: null,
        origin: this.stack,
        status: 'Not Started',
        tabTitle: `Asana — ${task.name}`,
      }));
  }

  async updateBugStatus(bug, newStatus) {
    const isCompleted = newStatus.toLowerCase().includes('done');

    await axios.put(
      `https://app.asana.com/api/1.0/tasks/${bug.id}`,
      {
        data: {
          completed: isCompleted,
          notes: isCompleted
            ? `${bug.description}\n\n🤖 bug-fix-agent: ${newStatus}`
            : bug.description,
        },
      },
      { headers: this.headers }
    );

    console.log(`📝 Updated Asana task ${bug.id} to "${newStatus}"`);
  }
}

module.exports = AsanaSource;