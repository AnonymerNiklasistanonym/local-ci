# local-ci

[![NPM Version](https://img.shields.io/npm/v/%40anonymerniklasistanonym%2Flocal-ci)](https://www.npmjs.com/package/@anonymerniklasistanonym/local-ci)

With this tool its possible to define a local CI pipeline which can for example be part of a git hook.
One of the reasons why this was created is that Powershell is horrible at running stuff in parallel (e.g. separate threads).

> [!WARNING]
> This is currently a WIP and not a working/finished project!
>
> TODOs:
>
> - [x] Log file support
> - [x] Correct return value
> - [x] Show return value of commands in output/logs
> - [x] Early exit on pipeline failure
> - [x] Filter jobs/stages
> - [x] Create a file log on demand
> - [x] Update design
>   - [x] Support different screen sizes/variable amount of jobs per stage with no visual bugs
> - [x] If it fails in non-interactive render error log as is
> - [x] Select first failed (not allowed to fail) job when jobs fail
> - [x] Add buttons/keyboard key listeners (if in interactive mode)
>   - [x] Button to rerun pipeline
>   - [ ] Button to rerun job
>   - [x] Copy the full log of the current job to the clipboard
> - [x] Detect bad error codes in commands
> - [x] Select preset on start
>   - [ ] Switch preset while running (navigate to preset selection)
> - [x] Investigate and fix windows blocking worker threads
> - [x] Implement selecting a shell like cmd, powershell
>   - [x] Allow presets to customize shells
> - [x] Implement variable substitution
> - [x] Switch interactive mode while running with `i` (add current value to instructions)
> - [x] Move shell resolver to convert step so the worker does not need to do it
> - [ ] Fix copy logs (total time, start time, cwd, verbose)
> - [ ] Update layout for more content (remove lines, toggle instructions?)
> - [ ] Rework hook install, preset selection, beta/local selection, argument transfer, recognize existing previous installs
> - [ ] Add option to generate example config and config schema
> - [ ] Spawn all job states at the same time and decouple running workers from there to make e.g. rerunning jobs and state determination after they are finished possible (update stage state every time a worker finishes -> determine from there if next stage should be run)

```
Usage: @anonymerniklasistanonym/local-ci [options] [mode]

run your own local ci for example as part of a git hook

Arguments:
  mode                         what should be done (choices: "info", "run", "hooks", default: "run")

Options:
  -V, --version                output the version number
  -f, --fullscreen             render in fullscreen (clears screen on exit) (default: false)
  -i, --interactive [when]     do not close the program if the pipeline has finished (choices:
                               "warning", "fail", "error", default: false)
  -t, --timestamps             show timestamps in logs (default: false)
  -p, --preset <preset>        select a preset from the local-ci config (default: "default")
  -v, --verbose                show extra info (default: false)
  --log-level-console <level>  set a custom log level for the console logger (set to silent during
                               fullscreen) (choices: "trace", "debug", "info", "warn", "error",
                               "fatal", default: "fatal")
  --log-level-file <level>     set a custom log level for the file logger (only enabled if a log
                               directory is given) (choices: "trace", "debug", "info", "warn",
                               "error", "fatal", default: "debug")
  --log-dir <path>             directory in which the logs should be written to or no logs
  --language <lang>            set display language (choices: "de", "en", default: "en")
  --config <path>              path to your local-ci config (default: ".local-ci.json")
  --only <stages/labels...>    only run specific stages (test) or labels (:test) [allowlist]
  --skip <stages/labels...>    exclude specific stages (build) or labels (:test) [blocklist]
  --also <stages/labels...>    also run specific stages (build) or labels (:fix)
  -h, --help                   display help for command
```

Demo:

![Demo](./docs/demo.png)

## Configration

A configuration file has a fixed [JSON schema](./local-ci.schema.json) (but supports comments inside the JSON file).
The structure is very simple:

- A list of stages that are being run **in sequence**
- Each stage has a set of jobs that are being run **in parallel**
- Each job has a list of commands that will be run **in sequence**

To quickly enable/disable stages and stages each of them has the following properties:

- `label`: A list of strings that will run this job in case it is found as part of the CLI option list `--only :label`
- `optional`: Does not run the job/stage if it wasn't explicitly specified via a `label`

Example:

```jsonc
{
  "$schema": "./local-ci.schema.json",
  "name": "example",
  "pipeline": {
    "stages": [
      {
        // Make sure that the dependencies are in sync
        "name": "install",
        "jobs": [
          {
            "name": "npm depdendencies",
            "commands": [["npm", "ci"]],
          },
        ],
      },
      {
        // Check that there are no format/lint or build issues
        "name": "check",
        "jobs": [
          {
            "name": "format",
            "allowedToFail": true,
            "commands": [["npm", "run", "format:check"]],
          },
          {
            "name": "format:fix",
            "explicit": true,
            "labels": ["fix"],
            "commands": [["npm", "run", "format"]],
          },
          {
            "name": "lint",
            "allowedToFail": true,
            "commands": [["npm", "run", "lint:check"]],
          },
          {
            "name": "lint:fix",
            "explicit": true,
            "labels": ["fix"],
            "commands": [["npm", "run", "lint"]],
          },
          {
            "name": "build",
            "commands": [["npm", "run", "build"]],
          },
        ],
      },
    ],
  },
}
```

Example arguments:

```sh
# write logs in the ./logs directory
# show additional information
# do not exit on pipeline fails, warnings or success but stay interactive
# run the program in fullscreen
# use German instead of the default English
# skip install and build schema job
--log-dir logs -v --interactive --also fix --fullscreen --language de --skip "#install" "build (schema)"
```

## Try it out

If `node` is installed and `npx` is available you can just run the following commands to try it out:

> You may want to use the latest beta for now:
>
> ```sh
> npx @anonymerniklasistanonym/local-ci@beta --version
> ```

```sh
npx @anonymerniklasistanonym/local-ci --version
# Need to install the following packages:
# @anonymerniklasistanonym/local-ci@0.1.0-b
# Ok to proceed? (y) y
# npm notice run npx
# npm notice run 'local-ci' --version
# 0.1.0b
```

Create an example file `.local-ci.json`:

```json
{
  "name": "Example",
  "presets": {
    "default": {
      "variables": {
        "SECONDS": "2"
      }
    }
  },
  "pipeline": {
    "stages": [
      {
        "name": "hello world",
        "jobs": [
          {
            "commands": [["echo", "hello world"]]
          },
          {
            "commands": [["sleep", "${LOCAL_CI:SECONDS}"]]
          }
        ]
      }
    ]
  }
}
```

And then run it:

```sh
npx @anonymerniklasistanonym/local-ci --interactive
```

To remove the package from the `npx` cache simply:

```sh
npm cache npx ls
# b27ccf027b339910: @anonymerniklasistanonym/local-ci
npm cache npx rm b27ccf027b339910
# Or forefully remove all cached entries
npm cache npx rm --force
```

## Build

The following command generates the files:

- `dist/cli.mjs`
- `dist/worker.mjs`

```sh
vp install # respects the package-lock.json lockfile by default!
vp pack
# Optional step to create a package file (.tgz)
vp pm pack
```

## Run

The file `cli.mjs` can then be run with:

```sh
vp run start
# or directly via node
node .
node dist/cli.mjs
```

> Without building it can be run using:
>
> ```sh
> vp run dev #--fullscreen --interactive
> ```

### Permissions

Sadly the permission system in `node` is quite weird in 2 ways:

- You can't just block internet access, you need to allow everything else
- If you call another child `node` process from within your current process with no internet access, that process will also inherit all of these permissions
  - Meaning if that process doesn't have permissions on its own you need to allow everything what the process requires
- Also the permission warnings are not automatically inherited so you will see the errors in every child process

```sh
# Technically enough to run the app
node --disable-warning=PERM0001 --disable-warning=PERM0002 --disable-warning=PERM0006 \
     --permission --allow-fs-read=* --allow-fs-write=* --allow-worker --allow-child-process \
     dist/cli.mjs
```

So if you for example want to run `oxlint` that uses native extensions you also need to `--allow-addons`.
