const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

async function geminiFix(prompt, screenshotBase64, projectPath) {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  // Read AGENT.md if it exists to give Gemini codebase context
  let agentContext = '';
  if (projectPath) {
    const agentMdPath = path.join(projectPath, 'AGENT.md');
    if (fs.existsSync(agentMdPath)) {
      agentContext = fs.readFileSync(agentMdPath, 'utf8');
      console.log('📖 AGENT.md found — giving Gemini codebase context');
    } else {
      console.warn('⚠️  No AGENT.md found — Gemini will fix without codebase context');
      console.warn('   Create an AGENT.md in your project root for better fixes');
    }
  }

  const parts = [];

  if (screenshotBase64) {
    parts.push({
      inlineData: {
        mimeType: 'image/png',
        data: screenshotBase64,
      },
    });
  }

  parts.push({
    text: `${agentContext ? `## Project Context\n${agentContext}\n\n---\n\n` : ''}${prompt}`
  });

  const result = await model.generateContent(parts);
  return result.response.text();
}

module.exports = geminiFix;