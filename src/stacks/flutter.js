function flutterPrompt(bugDescription, screenshotNote) {
    return `You are a Flutter/Dart expert fixing a bug in a Flutter mobile app.
  Read CLAUDE.md first to understand the project architecture.
  
  Bug reported by QA:
  ${bugDescription}
  
  ${screenshotNote}
  
  Instructions:
  1. Read CLAUDE.md to understand the architecture
  2. Find the exact file(s) causing this bug by exploring the codebase
  3. Fix it following the existing architecture and patterns
  4. Only change what is needed for this specific bug
  5. Do not add new packages without asking
  
  Common Flutter bug areas to check:
  - State management (Bloc/Cubit/Provider/Riverpod)
  - Navigation (GoRouter/AutoRoute)
  - Widget rebuilds and setState calls
  - Async/await and Future handling
  - Stream subscriptions`;
  }
  
  module.exports = flutterPrompt;