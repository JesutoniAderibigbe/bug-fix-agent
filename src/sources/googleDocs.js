const { google } = require('googleapis');
const https = require('https');
const BugSource = require('./base');

const COL_SCREENSHOT = 0;
const COL_DESCRIPTION = 1;
const COL_ORIGIN = 3;
const COL_STATUS = 4;

class GoogleDocsSource extends BugSource {
  constructor(config) {
    super();
    this.docId = config.googleDocId || process.env.GOOGLE_DOC_ID;
    this.stack = config.stack;
  }

  getAuthClient() {
    if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
      const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
      return new google.auth.GoogleAuth({
        credentials,
        scopes: [
          'https://www.googleapis.com/auth/documents',
          'https://www.googleapis.com/auth/drive.readonly',
        ],
      });
    }

    return new google.auth.GoogleAuth({
      keyFile: process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE || 'service-account.json',
      scopes: [
        'https://www.googleapis.com/auth/documents',
        'https://www.googleapis.com/auth/drive.readonly',
      ],
    });
  }

  extractText(elements = []) {
    return elements
      .map((el) => {
        if (el.textRun?.content) return el.textRun.content;
        if (el.richLinkElement?.richLinkProperties?.title) return el.richLinkElement.richLinkProperties.title;
        return '';
      })
      .join('')
      .trim();
  }

  extractInlineImageId(cell) {
    for (const block of cell.content || []) {
      for (const el of block.paragraph?.elements || []) {
        if (el.inlineObjectElement) {
          return el.inlineObjectElement.inlineObjectId;
        }
      }
    }
    return null;
  }

  async fetchImageAsBase64(doc, inlineObjectId, auth) {
    const inlineObject = doc.inlineObjects?.[inlineObjectId];
    if (!inlineObject) return null;

    const embeddedObject = inlineObject.inlineObjectProperties?.embeddedObject;
    const imageUri = embeddedObject?.imageProperties?.contentUri;
    if (!imageUri) return null;

    const client = await auth.getClient();
    const tokenResponse = await client.getAccessToken();
    const accessToken = tokenResponse.token;

    return new Promise((resolve, reject) => {
      const urlWithToken = `${imageUri}&access_token=${accessToken}`;
      https.get(urlWithToken, (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('base64')));
        res.on('error', reject);
      });
    });
  }

  async getBugs() {
    const auth = this.getAuthClient();
    const docsClient = google.docs({ version: 'v1', auth });

    const res = await docsClient.documents.get({
      documentId: this.docId,
      includeTabsContent: true,
    });

    const doc = res.data;
    const tabs = doc.tabs || [];
    const bugs = [];

    for (const tab of tabs) {
      const tabTitle = tab.documentTab?.title || 'Untitled Tab';
      const tabId = tab.tabProperties?.tabId;
      const body = tab.documentTab?.body;

      if (!body) continue;

      const tableBlock = body.content?.find((block) => block.table);
      if (!tableBlock) continue;

      const rows = tableBlock.table.tableRows || [];

      for (let rowIdx = 1; rowIdx < rows.length; rowIdx++) {
        const row = rows[rowIdx];
        const cells = row.tableCells || [];

        if (cells.length < 5) continue;

        const origin = this.extractText(cells[COL_ORIGIN]?.content?.[0]?.paragraph?.elements || []);
        const status = this.extractText(cells[COL_STATUS]?.content?.[0]?.paragraph?.elements || []);

        const isTargetStack = origin.toLowerCase().includes(this.stack.toLowerCase());
        const isNotStarted = status === '' || status.toLowerCase().includes('not started');

        if (!isTargetStack || !isNotStarted) continue;

        const descriptionLines = (cells[COL_DESCRIPTION]?.content || []).map((block) =>
          this.extractText(block.paragraph?.elements || [])
        );
        const description = descriptionLines.filter(Boolean).join('\n');

        const imageId = this.extractInlineImageId(cells[COL_SCREENSHOT]);
        let screenshotBase64 = null;

        if (imageId) {
          try {
            screenshotBase64 = await this.fetchImageAsBase64(doc, imageId, auth);
          } catch (e) {
            console.warn(`⚠️  Could not fetch image for row ${rowIdx}: ${e.message}`);
          }
        }

        bugs.push({
          id: `${tabId}-${rowIdx}`,
          tabId,
          tabTitle,
          rowIndex: rowIdx,
          description,
          screenshotBase64,
          origin,
          status,
          // keep tableBlock startIndex for status update
          _tableBlock: tableBlock,
        });
      }
    }

    return bugs;
  }

  async updateBugStatus(bug, newStatus) {
    const auth = this.getAuthClient();
    const docsClient = google.docs({ version: 'v1', auth });

    const res = await docsClient.documents.get({
      documentId: this.docId,
      includeTabsContent: true,
    });

    const doc = res.data;
    const tab = doc.tabs?.find((t) => t.tabProperties?.tabId === bug.tabId);
    if (!tab) throw new Error(`Tab ${bug.tabId} not found`);

    const body = tab.documentTab?.body;
    const tableBlock = body?.content?.find((block) => block.table);
    if (!tableBlock) throw new Error('Table not found in tab');

    const row = tableBlock.table.tableRows[bug.rowIndex];
    const statusCell = row?.tableCells?.[COL_STATUS];
    if (!statusCell) throw new Error('Status cell not found');

    const cellContent = statusCell.content?.[0];
    const startIndex = cellContent?.startIndex;
    const endIndex = cellContent?.endIndex;

    if (startIndex == null || endIndex == null) {
      throw new Error('Could not determine status cell range');
    }

    await docsClient.documents.batchUpdate({
      documentId: this.docId,
      requestBody: {
        requests: [
          {
            deleteContentRange: {
              range: { startIndex, endIndex: endIndex - 1, tabId: bug.tabId },
            },
          },
          {
            insertText: {
              location: { index: startIndex, tabId: bug.tabId },
              text: newStatus,
            },
          },
        ],
      },
    });

    console.log(`📝 Updated status for row ${bug.rowIndex} to "${newStatus}"`);
  }
}

module.exports = GoogleDocsSource;