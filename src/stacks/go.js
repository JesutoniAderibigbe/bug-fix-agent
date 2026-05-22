function goPrompt(bugDescription, screenshotNote) {
    return `You are a Go expert fixing a bug in a Go backend application.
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
  
  Common Go bug areas to check:
  - HTTP handlers and middleware
  - Goroutines and channels
  - Error handling and wrapping
  - Database queries and transactions
  - Struct methods and interfaces
  - Context propagation`;
  }
  
  module.exports = goPrompt;