function vuePrompt(bugDescription, screenshotNote) {
    return `You are a Vue.js expert fixing a bug in a Vue web application.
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
  
  Common Vue bug areas to check:
  - Reactivity system (ref, reactive, computed)
  - Component lifecycle hooks
  - Props and emits
  - Vuex/Pinia store
  - Vue Router navigation`;
  }
  
  module.exports = vuePrompt;