const { spawnSync } = require('child_process');
const path = require('path');

const cli = path.join(__dirname, 'node_modules', '@cloudbase', 'cli', 'bin', 'tcb');
const commands = [
  { TableName: 'users', CommandType: 'COMMAND', Command: JSON.stringify({ count: 'users' }) },
  { TableName: 'collections', CommandType: 'COMMAND', Command: JSON.stringify({ count: 'collections' }) },
  {
    TableName: 'collections',
    CommandType: 'COMMAND',
    Command: JSON.stringify({
      find: 'collections',
      filter: { _id: 'projects' },
      limit: 1,
    }),
  },
];

const result = spawnSync(
  process.execPath,
  [cli, 'db', 'nosql', 'execute', '--command', JSON.stringify(commands), '--json'],
  { encoding: 'utf8', cwd: __dirname, timeout: 60000 },
);

if (result.stdout) {
  try {
    const parsed = JSON.parse(result.stdout);
    console.log(JSON.stringify(parsed, null, 2));
  } catch {
    console.log(result.stdout);
  }
}
if (result.stderr) console.error(result.stderr);
process.exit(result.status || 0);
