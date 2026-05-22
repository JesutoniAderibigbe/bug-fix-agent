const axios = require('axios');
const BugSource = require('./base');

class NotionSource extends BugSource {
  constructor(config) {
    super();
    this.databaseId = config.notionDatabaseId || process.env.NOTION_DATABASE_ID;
    this.stack = config.stack;
    this.headers = {
      Authorization: `Bearer ${process.env.NOTION_API_KEY}`,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json',
    };
  }

  async getBugs() {
    const response = await axios.post(
      `https://api.notion.com/v1/databases/${this.databaseId}/query`,
      {
        filter: {
          and: [
            {
              property: 'Origin',
              rich_text: { contains: this.stack },
            },
            {
              property: 'Status',
              status: { equals: 'Not Started' },
            },
          ],
        },
      },
      { headers: this.headers }
    );

    return response.data.results.map((page) => {
      const props = page.properties;

      const description = props['Bugs / Issues']?.rich_text
        ?.map((t) => t.plain_text)
        .join('') || '';

      const screenshotUrl = props['Screenshot']?.files?.[0]?.file?.url || null;

      return {
        id: page.id,
        description,
        screenshotBase64: null, // Notion file URLs need separate download
        screenshotUrl,
        origin: props['Origin']?.rich_text?.[0]?.plain_text || '',
        status: props['Status']?.status?.name || '',
        tabTitle: 'Notion Database',
      };
    });
  }

  async updateBugStatus(bug, newStatus) {
    await axios.patch(
      `https://api.notion.com/v1/pages/${bug.id}`,
      {
        properties: {
          Status: {
            status: { name: newStatus },
          },
        },
      },
      { headers: this.headers }
    );

    console.log(`📝 Updated Notion page ${bug.id} to "${newStatus}"`);
  }
}

module.exports = NotionSource;