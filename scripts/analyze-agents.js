#!/usr/bin/env node
// Read-only analyzer for local Claude Code subagent usage (~/.claude/projects).
// Helps diagnose why the built-in general-purpose agent is chosen over atelier agents
// (explorer, router, builder, reviewer, architect). Never modifies any file.
// Usage: node scripts/analyze-agents.js [projects-dir] [--limit 10]
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

function walkJsonl(dir, out) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkJsonl(full, out);
    else if (ent.isFile() && ent.name.endsWith('.jsonl')) out.push(full);
  }
}

function main() {
  const args = process.argv.slice(2);
  let dir = path.join(os.homedir(), '.claude', 'projects');
  let limit = 10;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--limit' && args[i + 1]) { limit = Math.max(1, parseInt(args[++i], 10) || 10); }
    else if (args[i] === '-h' || args[i] === '--help') {
      console.log('Usage: node scripts/analyze-agents.js [projects-dir] [--limit N]');
      process.exit(0);
    } else if (!args[i].startsWith('-')) dir = args[i];
  }
  if (!fs.existsSync(dir)) {
    console.log(`No Claude projects directory found at: ${dir}`);
    process.exit(0);
  }

  const files = [];
  walkJsonl(dir, files);
  const counts = {};
  const gpSamples = [];

  for (const file of files) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { continue; }
    for (const line of text.split('\n')) {
      if (!line.includes('subagent_type') && !line.includes('"Agent"')) continue;
      let obj;
      try { obj = JSON.parse(line); } catch (e) { continue; }
      const content = obj && obj.message && Array.isArray(obj.message.content) ? obj.message.content : [];
      for (const block of content) {
        if (!block || block.type !== 'tool_use') continue;
        if (block.name !== 'Agent' && block.name !== 'Task') continue;
        const input = block.input || {};
        const type = typeof input.subagent_type === 'string' && input.subagent_type ? input.subagent_type : 'general-purpose';
        counts[type] = (counts[type] || 0) + 1;
        if (type === 'general-purpose' && gpSamples.length < limit) {
          const desc = String(input.description || input.prompt || '').replace(/\s+/g, ' ').trim().slice(0, 120);
          if (desc) gpSamples.push(desc);
        }
      }
    }
  }

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  console.log(`Scanned ${files.length} session file(s), ${total} subagent call(s):`);
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  for (const [name, c] of sorted) {
    const pct = total ? ((c / total) * 100).toFixed(1) : '0.0';
    console.log(`  ${name.padEnd(22)} ${String(c).padStart(5)} (${pct}%)`);
  }
  if (gpSamples.length) {
    console.log(`\nSample general-purpose descriptions (up to ${limit}):`);
    for (const s of gpSamples) console.log(`  - ${s}`);
    console.log('\nTip: read-only searches -> explorer; code edits -> builder; reviews -> reviewer; planning/ADRs -> architect.');
  }
}

main();
