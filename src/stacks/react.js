function reactPrompt(bugDescription, screenshotNote) {
    return `You are a React expert fixing a bug in a React web application.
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
  
  Common React bug areas to check:
  - Component state and props
  - useEffect dependencies
  - Event handlers
  - Conditional rendering
  - API calls and data fetching`;
  }
  
  module.exports = reactPrompt;