class BugSource {
    async getBugs() {
      throw new Error('getBugs() must be implemented by the source');
    }
  
    async updateBugStatus(bugId, status) {
      throw new Error('updateBugStatus() must be implemented by the source');
    }
  }
  
  module.exports = BugSource;