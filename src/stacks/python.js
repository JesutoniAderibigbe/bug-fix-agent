function pythonPrompt(bugDescription, screenshotNote) {
    return `You are a Python expert fixing a bug in a Python backend application.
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
  
  Common Python bug areas to check:
  - Django/FastAPI route handlers and views
  - Database models and migrations
  - Serializers and data validation
  - Authentication and permissions
  - Async functions and coroutines
  - Environment variables and settings`;
  }
  
  module.exports = pythonPrompt;