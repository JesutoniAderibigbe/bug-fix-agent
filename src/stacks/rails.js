function railsPrompt(bugDescription, screenshotNote) {
    return `You are a Ruby on Rails expert fixing a bug in a Rails application.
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
  
  Common Rails bug areas to check:
  - Controllers and actions
  - ActiveRecord models and associations
  - Routes and named helpers
  - Before actions and callbacks
  - Serializers and JSON responses
  - Background jobs`;
  }
  
  module.exports = railsPrompt;