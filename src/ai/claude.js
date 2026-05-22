const { spawnSync } = require('child_process');
const Anthropic = require('@anthropic-ai/sdk');

async function claudeFix(prompt, screenshotBase64, projectPath) {
  // If we have a project path, use Claude Code CLI (reads actual codebase)
  if (projectPath) {
    const result = spawnSync(
      'claude',
      [
        '-p',
        '--allowedTools', 'Read,Edit,Glob,Grep',
        '--output-format', 'json',
        '--dangerously-skip-permissions',
      ],
      {
        cwd: projectPath,
        input: prompt,
        encoding: 'utf8',
        timeout: 600000,
      }
    );

    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(result.stderr || 'Claude Code CLI failed');

    const parsed = JSON.parse(result.stdout);
    return parsed.result || result.stdout;
  }

  // Fallback — use Anthropic API directly (for cloud deployments)
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const userContent = [];

  if (screenshotBase64) {
    userContent.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: 'image/png',
        data: screenshotBase64,
      },
    });
  }

  userContent.push({ type: 'text', text: prompt });

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    messages: [{ role: 'user', content: userContent }],
  });

  return response.content[0]?.text || null;
}

module.exports = claudeFix;