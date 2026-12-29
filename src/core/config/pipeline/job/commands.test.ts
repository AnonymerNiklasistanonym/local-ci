import { describe, it } from 'vite-plus/test';

import { assertValid } from '../../utils.test.js';
import {
  RawCommandT,
  ShellCommandT,
  CommandsT,
  PlatformCommandsT,
  type RawCommand,
  type ShellCommand,
  type Commands,
  type PlatformCommands,
} from './commands.js';

describe('RawCommand', () => {
  it('should accept command as string', () => {
    assertValid(RawCommandT, 'echo "Hello World!"' satisfies RawCommand);
  });

  it('should accept command as list of strings', () => {
    assertValid(RawCommandT, ['echo', 'Hello World!'] satisfies RawCommand);
  });
});

describe('ShellCommand', () => {
  it('should accept a raw command with a known shell', () => {
    assertValid(ShellCommandT, { run: 'echo "Hello World!"', shell: 'bash' } satisfies ShellCommand);
    assertValid(ShellCommandT, { run: ['echo', 'Hello World!'], shell: 'bash' } satisfies ShellCommand);
  });

  it('should accept a raw command with a custom shell', () => {
    assertValid(ShellCommandT, { run: 'echo "Hello World!"', shell: '/custom/bash' } satisfies ShellCommand);
    assertValid(ShellCommandT, { run: ['echo', 'Hello World!'], shell: '/custom/bash' } satisfies ShellCommand);
  });
});

describe('Commands', () => {
  it('should accept a command list', () => {
    assertValid(CommandsT, 'echo "Hello World!"' satisfies Commands);
    assertValid(CommandsT, ['echo "Hello World!"'] satisfies Commands);
    assertValid(CommandsT, [] satisfies Commands);
    assertValid(CommandsT, [['echo', 'Hello World!']] satisfies Commands);
    assertValid(CommandsT, { run: ['echo', ' World!'], shell: 'bash' } satisfies Commands);
    assertValid(CommandsT, [{ run: ['echo', ' World!'], shell: 'bash' }] satisfies Commands);
  });
});

describe('PlatformCommands', () => {
  it('should accept a command list', () => {
    assertValid(PlatformCommandsT, 'echo "Hello World!"' satisfies PlatformCommands);
    assertValid(PlatformCommandsT, ['echo "Hello World!"'] satisfies PlatformCommands);
    assertValid(PlatformCommandsT, [['echo', 'Hello World!']] satisfies PlatformCommands);
  });

  it('should accept a platform override list', () => {
    assertValid(PlatformCommandsT, {
      darwin: [['echo', 'Hello World!']],
      default: 'echo "Hello World!"',
      linux: ['echo "Hello World!"'],
      win32: { run: 'Write-Host "Hello World!"', shell: 'pwsh' },
    } satisfies PlatformCommands);
  });
});
