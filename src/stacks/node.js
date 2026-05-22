function nodePrompt(bugDescription, screenshotNote) {
    return `You are a Node.js expert fixing a bug in a Node.js backend application.
  Read the README.md first to understand the project architecture.
  
  Bug reported by QA:
  ${bugDescription}
  
  ${screenshotNote}
  
  Instructions:
  1. Read README.md to understand the architecture
  2. Find the exact file(s) causing this bug by exploring the codebase
  3. Fix it following the existing architecture and patterns
  4. Only change what is needed for this specific bug
  5. Do not add new packages without asking
  
  Common Node.js bug areas to check:
  - Async/await and Promise handling
  - Express middleware order
  - Database queries and connections
  - Error handling and try/catch
  - Environment variables and config`;
  }
  
  module.exports = nodePrompt;