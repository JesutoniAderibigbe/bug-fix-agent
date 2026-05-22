const axios = require('axios');
const BugSource = require('./base');

class TrelloSource extends BugSource {
  constructor(config) {
    super();
    this.boardId = config.trelloBoardId || process.env.TRELLO_BOARD_ID;
    this.stack = config.stack;
    this.apiKey = process.env.TRELLO_API_KEY;
    this.token = process.env.TRELLO_TOKEN;
  }

  get authParams() {
    return { key: this.apiKey, token: this.token };
  }

  async getBugs() {
    // Get all lists on the board
    const listsRes = await axios.get(
      `https://api.trello.com/1/boards/${this.boardId}/lists`,
      { params: this.authParams }
    );

    // Find the "Not Started" or "To Do" list
    const todoList = listsRes.data.find((list) =>
      list.name.toLowerCase().includes('not started') ||
      list.name.toLowerCase().includes('to do') ||
      list.name.toLowerCase().includes('todo')
    );

    if (!todoList) {
      console.warn('⚠️  Could not find a "Not Started" or "To Do" list on this Trello board');
      return [];
    }

    // Get all cards in that list
    const cardsRes = await axios.get(
      `https://api.trello.com/1/lists/${todoList.id}/cards`,
      { params: { ...this.authParams, attachments: true } }
    );

    // Filter cards that match the stack label
    const stackCards = cardsRes.data.filter((card) =>
      card.labels?.some((label) =>
        label.name.toLowerCase().includes(this.stack.toLowerCase())
      )
    );

    return stackCards.map((card) => {
      const screenshotAttachment = card.attachments?.find((a) =>
        a.mimeType?.startsWith('image/')
      );

      return {
        id: card.id,
        listId: todoList.id,
        description: `${card.name}\n\n${card.desc || ''}`,
        screenshotBase64: null,
        screenshotUrl: screenshotAttachment?.url || null,
        origin: this.stack,
        status: 'Not Started',
        tabTitle: `Trello — ${card.name}`,
        // Store "In Progress" and "Done" list IDs for status updates
        _boardId: this.boardId,
      };
    });
  }

  async updateBugStatus(bug, newStatus) {
    // Find the target list by name
    const listsRes = await axios.get(
      `https://api.trello.com/1/boards/${this.boardId}/lists`,
      { params: this.authParams }
    );

    const targetList = listsRes.data.find((list) =>
      list.name.toLowerCase().includes(newStatus.toLowerCase())
    );

    if (!targetList) {
      console.warn(`⚠️  Could not find list "${newStatus}" on Trello board`);
      return;
    }

    await axios.put(
      `https://api.trello.com/1/cards/${bug.id}`,
      null,
      { params: { ...this.authParams, idList: targetList.id } }
    );

    console.log(`📝 Moved Trello card ${bug.id} to "${newStatus}"`);
  }
}

module.exports = TrelloSource;