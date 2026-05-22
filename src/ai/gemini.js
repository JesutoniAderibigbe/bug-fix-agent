const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

// Tool definition — tells Gemini it can edit files
const tools = [
  {
    functionDeclarations: [
      {
        name: 'read_file',
        description: 'Read the contents of a file in the project codebase',
        parameters: {
          type: 'OBJECT',
          properties: {
            file_path: {
              type: 'STRING',
              description: 'The relative path to the file e.g. src/components/Button.jsx',
            },
          },
          required: ['file_path'],
        },
      },
      {
        name: 'list_files',
        description: 'List all files in a directory',
        parameters: {
          type: 'OBJECT',
          properties: {
            directory: {
              type: 'STRING',
              description: 'The relative path to the directory e.g. src/components',
            },
          },
          required: ['directory'],
        },
      },
      {
        name: 'edit_file',
        description: 'Edit a file in the project codebase with the fixed content',
        parameters: {
          type: 'OBJECT',
          properties: {
            file_path: {
              type: 'STRING',
              description: 'The relative path to the file to edit e.g. src/components/Button.jsx',
            },
            new_content: {
              type: 'STRING',
              description: 'The complete new content of the file after the fix',
            },
            explanation: {
              type: 'STRING',
              description: 'Brief explanation of what was changed and why',
            },
          },
          required: ['file_path', 'new_content', 'explanation'],
        },
      },
    ],
  },
];

// Handle tool calls from Gemini
function handleToolCall(toolName, toolArgs, projectPath) {
  if (toolName === 'read_file') {
    const fullPath = path.join(projectPath, toolArgs.file_path);
    if (!fs.existsSync(fullPath)) {
      return `File not found: ${toolArgs.file_path}`;
    }
    const content = fs.readFileSync(fullPath, 'utf8');
    console.log(`📖 Gemini read: ${toolArgs.file_path}`);
    return content;
  }

  if (toolName === 'list_files') {
    const fullPath = path.join(projectPath, toolArgs.directory);
    if (!fs.existsSync(fullPath)) {
      return `Directory not found: ${toolArgs.directory}`;
    }
    const files = getAllFiles(fullPath, projectPath);
    console.log(`📂 Gemini listed: ${toolArgs.directory} (${files.length} files)`);
    return files.join('\n');
  }

  if (toolName === 'edit_file') {
    const fullPath = path.join(projectPath, toolArgs.file_path);

    // Make sure the directory exists
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });

    // Write the fixed content
    fs.writeFileSync(fullPath, toolArgs.new_content, 'utf8');
    console.log(`✏️  Gemini edited: ${toolArgs.file_path}`);
    console.log(`   Reason: ${toolArgs.explanation}`);
    return `Successfully edited ${toolArgs.file_path}`;
  }

  return `Unknown tool: ${toolName}`;
}

// Recursively get all files in a directory
function getAllFiles(dirPath, projectPath, files = []) {
  const items = fs.readdirSync(dirPath);

  for (const item of items) {
    // Skip hidden folders and common non-source folders
    if (item.startsWith('.') || item === 'node_modules' || item === 'build' || item === '.dart_tool') {
      continue;
    }

    const fullPath = path.join(dirPath, item);
    const relativePath = path.relative(projectPath, fullPath);

    if (fs.statSync(fullPath).isDirectory()) {
      getAllFiles(fullPath, projectPath, files);
    } else {
      files.push(relativePath);
    }
  }

  return files;
}

async function geminiFix(prompt, screenshotBase64, projectPath) {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    tools: projectPath ? tools : [], // Only use tools if we have a project path
  });

  // Read AGENT.md if it exists
  let agentContext = '';
  if (projectPath) {
    const agentMdPath = path.join(projectPath, 'AGENT.md');
    if (fs.existsSync(agentMdPath)) {
      agentContext = fs.readFileSync(agentMdPath, 'utf8');
      console.log('📖 AGENT.md found — giving Gemini codebase context');
    } else {
      console.warn('⚠️  No AGENT.md found — create one for better fixes');
    }
  }

  const systemInstruction = projectPath
    ? `You are an expert software engineer fixing bugs in a real codebase.

You have access to tools to read and edit files directly.

Your workflow:
1. Read AGENT.md first if it exists to understand the architecture
2. Use list_files to explore the project structure
3. Use read_file to read relevant files
4. Use edit_file to apply the fix directly to the file
5. Only change what is needed for this specific bug
6. Follow existing patterns and conventions exactly

${agentContext ? `## Project Context from AGENT.md\n${agentContext}` : ''}

IMPORTANT: Always use edit_file to apply the actual fix. Do not just describe what to change.`
    : `You are an expert software engineer. Analyze the bug and provide a clear fix suggestion.`;

  const userContent = [];

  if (screenshotBase64) {
    userContent.push({
      inlineData: {
        mimeType: 'image/png',
        data: screenshotBase64,
      },
    });
  }

  userContent.push({ text: prompt });

  // Start the conversation
  const chat = model.startChat({
    systemInstruction,
    history: [],
  });

  let response = await chat.sendMessage(userContent);
  let summary = '';

  // Agentic loop — keep going until Gemini stops calling tools
  let maxTurns = 20;
  let turn = 0;

  while (turn < maxTurns) {
    turn++;
    const candidate = response.candidates?.[0];
    const content = candidate?.content;

    if (!content) break;

    // Check if Gemini wants to call any tools
    const toolCalls = content.parts?.filter((p) => p.functionCall) || [];

    if (toolCalls.length === 0) {
      // No more tool calls — Gemini is done
      const textParts = content.parts?.filter((p) => p.text) || [];
      summary = textParts.map((p) => p.text).join('');
      break;
    }

    // Execute each tool call
    const toolResults = [];

    for (const part of toolCalls) {
      const { name, args } = part.functionCall;
      console.log(`🔧 Gemini calling tool: ${name}`);

      const result = projectPath
        ? handleToolCall(name, args, projectPath)
        : 'No project path configured';

      toolResults.push({
        functionResponse: {
          name,
          response: { result },
        },
      });
    }

    // Send tool results back to Gemini
    response = await chat.sendMessage(toolResults);
  }

  if (turn >= maxTurns) {
    console.warn('⚠️  Gemini reached max turns limit');
  }

  return summary || 'Fix applied via Gemini tool calls';
}

module.exports = geminiFix;