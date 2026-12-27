import { type Static, Type } from 'typebox';

//#region Raw Command
export const RawCommandT = Type.Union(
  [
    Type.Array(
      Type.String({
        description: 'Command that should be run without shell interpretation',
      }),
      {
        minItems: 1,
      },
    ),
    Type.String({
      description: 'Command that should be run using the shell',
    }),
  ],
  {
    additionalProperties: false,
    description: 'A list of commands to execute',
    title: 'Command',
  },
);
export type RawCommand = Static<typeof RawCommandT>;
//#endregion

//#region Platform / Shell
const PlatformKeyT = Type.Union([
  Type.Literal('win32'),
  Type.Literal('linux'),
  Type.Literal('darwin'),
  Type.Literal('default'),
]);
export type PlatformKey = Static<typeof PlatformKeyT>;

const ShellT = Type.Union([
  Type.Literal('pwsh'),
  Type.Literal('cmd'),
  Type.Literal('bash'),
  Type.Literal('sh'),
  Type.String(),
]);
export type Shell = Static<typeof ShellT>;
//#endregion

// One invocable command: which shell, and what to run in it.
export const ShellCommandT = Type.Object(
  {
    run: RawCommandT,
    shell: ShellT,
  },
  { additionalProperties: false },
);
export type ShellCommand = Static<typeof ShellCommandT>;

// Add a custom shell to a command
const RawOrShellCommandT = Type.Union([RawCommandT, ShellCommandT]);
export type RawOrShellCommand = Static<typeof RawOrShellCommandT>;

//#region Command
export const CommandsT = Type.Union(
  [
    // One command
    RawOrShellCommandT,
    // List of commands
    Type.Array(RawOrShellCommandT),
  ],
  {
    description: 'A list of commands or a command to execute in order',
    title: 'Command',
  },
);
export type Commands = Static<typeof CommandsT>;
//#endregion

//#region Platform Commands
export const PlatformCommandsT = Type.Union(
  [
    CommandsT,
    Type.Partial(
      Type.Object({
        darwin: CommandsT,
        default: CommandsT,
        linux: CommandsT,
        win32: CommandsT,
      }),
      {
        additionalProperties: false,
        minProperties: 1,
      },
    ),
  ],
  {
    description: 'A list of commands or a command to execute in order with an optional platform override',
    title: 'Platform Commands',
  },
);
export type PlatformCommands = Static<typeof PlatformCommandsT>;
//#endregion

//#region Internal Command
export const InternalCommandT = Type.Object(
  {
    command: Type.Union([Type.Array(Type.String()), Type.String()]),
    cwd: Type.Optional(Type.String()),
    shell: Type.Optional(
      Type.Object({
        args: Type.Optional(
          Type.Array(Type.String(), {
            description: 'Arguments that will be prepended to the actual commands',
          }),
        ),
        file: Type.String(),
        flag: Type.Optional(Type.String()),
        name: Type.String(),
      }),
    ),
  },
  {
    title: 'Internal Command',
  },
);
export type InternalCommand = Static<typeof InternalCommandT>;
//#endregion
