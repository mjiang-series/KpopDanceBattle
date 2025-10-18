---
description:
globs:
alwaysApply: true
---

# VibeForge

Vibeforge is a tool which is used to create, manage, and deploy games within the venus environment. It provides a Phaser 3 Vite template for making H5 games as well as a command line interface for easy use of vibeforge as a whole. It is recommended that all interaction with Vibeforge is done through the command line.

## Command Line Interface (CLI)

The command line interface is the intended method for utilizing Vibeforge. It is possible to achieve everything you need regarding creating, managing, and deploying games to venus.

## NAME

vf - Vibeforge game development and deployment tool

## SYNOPSIS

```bash
vf help
vf login
vf logout
vf whoami
vf status
vf submit
vf create
vf init
```

## DESCRIPTION

vf is the Vibeforge command line interface for creating, managing, and deploying HTML5 games within the Venus environment. It provides a comprehensive set of tools for game development workflow including project creation, authentication, game submission, and version management.

All interactions with Vibeforge should be performed through this command line interface. The tool is compatible with CI/CD pipelines and automation scripts.

## HTML5 games

HTML 5 games are the backbone of Vibeforge. An HTML 5 game is any directory which conceptually contains an HTML 5 standalone project. What is meant by the term 'standalone' is that the game can be fully executed simply by opening the index.html file within a browser.

Vibeforge is similar to node projects in that many vf commands only work when inside an HTML5 game directory. Running `vf create` is analogous to running `create-react-app` where it creates a directory containing a template for an HTML 5 game. Navigating to that directory and invoking `vf submit` will then submit that game to venus. Thus, many of the commands require being in the correct directory in order for them to work.
in    
## Build Requirements

For security and performance reasons, games must be submitted from a **build/production folder**, not from development directories. Before submitting, ensure you:

1. Build your project: `npm run build`
2. Submit the build folder: `vf submit --path dist` (or your build folder name)

Submitting from development directories (containing `src/`, `node_modules/`, `package.json`, etc.) is not allowed.

## GLOBAL OPTIONS

--version
: Display the current version of Vibeforge and check for available updates.

## COMMANDS

### help

`vf [help]`

Display usage information and list all available commands. This is the default behavior when no command is specified.

Exit Status: 0 on success.

### login

`vf login`

Authenticate user via Firebase OAuth. Opens the default web browser for authentication and saves session information for subsequent commands. Requires TTY (An interactive terminal) in order to open a browser for authenticating. THUS THIS COMMAND NEEDS TO BE MANUALLY RUN BY A USER.

Exit Status: 0 on successful authentication, 1 on failure.

### logout

`vf logout`

Clear the current user session and remove stored authentication data. If no user is currently logged in, displays a warning message.

Exit Status: 0 on success.

### whoami

`vf whoami`

Display current user session information including developer details and authentication status.

Output when authenticated:

```text
Current User Information

  Name: [User's display name]
  User ID: [Firebase user ID]
  Session Expires: [Formatted expiration date and time]
```

Output when not authenticated:

```text
⚠ You are not logged in

Use vf login to sign in to your account.
```

Exit Status: 0 if logged in, 1 if not authenticated.

### status

`vf status`

Show current game status and information. This command must be run from within a Vibeforge game directory (where a .vibeforge file exists).

Output when successful:

```text
📊 Game Status

Local Configuration:
  Game ID: [game-uuid]
  Name: [game-name]
  Current Version: [version-number]
  Last Updated: [date-time]

Fetching remote game information...

Remote Game Information:
  Name: [game-name]
  Status: [PUBLISHED|DRAFT|TESTING]
  Description: [game-description]
  Repository: [repository-url]
  Created: [date-time]
  Last Updated: [date-time]
```

Prerequisites: Must be in an HTML5 game directory with a .vibeforge file.

Exit Status: 0 on success, 1 if not in a valid game directory.

### submit

Submit a new game or update an existing game on the Vibeforge platform. Submitting a new game will publish the game to the venus platform. If the game already exists, and the --update-type flag is used venus, upon receiving the update, will publish a new versioned instance of the game.

Must be run from within a **build/production folder** of an HTML5 game directory. Development directories are not allowed for security and performance reasons.

#### New Game Submission

`vf submit --name "Game Name" --description "Game Description" [OPTIONS]`

Submit a new game to the Vibeforge platform.

Required Options:
--name "Game Name"
: Specify the display name for the game. Must be quoted if contains spaces.

--description "Game Description"
: Provide a description of the game. Must be quoted if contains spaces.

Optional Options:
--path "Directory"
: Path to game directory. Defaults to current working directory if not supplied.

--category "category"
: Game category classification. Whatever you want the category to be. Must be quoted if contains spaces.

--tags "tag1,tag2,tag3"
: Comma-separated list of tags for game classification. Must be quoted.

--policy [permissive|balanced|strict|paranoid|disabled]
: Security policy level. Valid values: "permissive", "balanced", "strict", "paranoid", "disabled". Defaults to "balanced".

--changelog "Release notes"
: Optional release notes or changelog for this version. Describes what's new or changed in this version.

#### Update Existing Game

`vf submit --update-type [major|minor|patch] [OPTIONS]`

Submits a newer version of an existing game to venus in order to update venus' online catalog. This command should only be used when a .vibeforge file exists in the current directory as the .vibeforge file contains information about the published game that is required by venus to update.

Required Options:
--update-type [patch|minor|major]
: Version update type. Valid values: "patch", "minor", "major".

Optional Options:
--policy *POLICY*
: Security policy level. Valid values: "permissive", "balanced", "strict", "paranoid", "disabled". Defaults to "balanced".

--changelog "Release notes"
: Optional release notes or changelog for this version update. Describes what's new, fixed, or changed in this version.

Prerequisites:

- User must be logged in via vf login.
- User must be in a **build/production folder** (not development directory)
- For updates: A .vibeforge file must exist in the project root directory.

Exit Status: 0 on successful submission/update, 1 on error.

Examples:

New game submission:

```bash
vf submit --name "Space Adventure" --description "An exciting space exploration game" --category "adventure" --tags "space,action,3d" --changelog "Initial release with basic gameplay"
```

Updating existing game:

```bash
vf submit --update-type patch --changelog "Fixed collision detection bug"
vf submit --update-type minor --changelog "Added new power-ups and levels"
vf submit --update-type major --changelog "Complete gameplay overhaul"
```

### create

`vf create [["Project Name"]] [--description "Description"] [--developer "Developer Name"] [--template template-name] ["Directory"]`

Create a new Phaser 3 HTML5 game project with Vite build system and Venus SDK integration.

Arguments:
"Project Name"
: Name of the new project (optional, first positional argument). If not provided, uses the template name as default. Project name can only contain lowercase letters, numbers, and hyphens.

"Directory"
: Optional target directory path (second positional argument).

Optional Options:
--description *"Project Description"*
: Provide a description of the project (must be quoted if contains spaces).

--developer *"Developer Name"*
: Specify the developer or studio name (must be quoted if contains spaces).

--template *"template-name"*
: Specify which template to use ("pokeseries" or "default"). Defaults to "pokeseries".

Exit Status: 0 on successful creation, 1 on error.

Examples:

```bash
# Create a basic game project (uses 'pokeseries' template and name)
vf create

# Create with custom name
vf create my-game

# Create with description and developer
vf create my-awesome-game --description "An exciting adventure game" --developer "Your Studio"

# Create with specific template (name defaults to template name)
vf create --template default

# Create in specific directory
vf create my-game ./games/
```

output when a game is succesfully created:

```text
Project: "Project Name"
Location: /home/cooper/vibeforge-html5-template/project-name

Next steps:
1. cd project-name
2. Open index.html in your browser
3. Start developing your game!
4. Submit with: vf submit
```

### init

`vf init`

`init` is meant to be used if you already have an HTML 5 game that you developed outside of the Vibeforge environment, but want to port it into the Viebforge environment. `init` initializes the current directory with Vibeforge rules and the Venus SDK. Sets up the necessary configuration files and development environment.

This way, you can integrate the many tools and features available specifically within venus into a pre-existing HTML 5 game.

Exit Status: 0 on successful initialization, 1 on error.

Prerequisites:

- User must be logged in via vf login.
- User must be in an HTML 5 game directory


### instances

`vf instances [action] [instanceId] [OPTIONS]`

Manage H5 game instances in the Venus environment. Instances represent individual deployments or sessions of your game, each with unique configurations, metadata, and shareable links.

Must be run from within an HTML5 game directory that has been submitted to Venus.

#### Actions

**list** - List all instances for the current game

`vf instances list`

or simply:

`vf instances`

Displays all instances associated with the current game, including their IDs, names, versions, visibility status, metadata, and OneLink URLs.

Output example:

```text
📱 H5 Game Instances - Game: My Awesome Game
Total: 2 instances

🔍 Instance Metadata Summary from:
Instance "Player Session 1" (Public):
  - ID: abc123xyz
  - H5AppId: game_456
  - Version: 1.0.0
  - Name: Player Session 1
  - OneLink: https://venus.com/play/abc123xyz
  - Metadata: {
      "userId": "user_123",
      "level": 5
    }
  - Created: 2025-10-01T10:30:00.000Z
  - Updated: 2025-10-01T10:30:00.000Z

Instance "Test Session" (Unlisted):
  - ID: def456uvw
  - H5AppId: game_456
  - Version: current
  - Name: Test Session
  - OneLink: https://venus.com/play/def456uvw
  - Created: 2025-10-01T11:00:00.000Z
  - Updated: 2025-10-01T11:00:00.000Z
```

**create** - Create a new instance

`vf instances create --name <name> [--game-version <version>] [--metadata <json>]`

Creates a new instance of your game with specified configuration.

Required Options:
--name "Instance Name"
: The name/identifier for this instance. Must be quoted if contains spaces.

Optional Options:
--game-version "version"
: Specific game version for this instance. If not provided, defaults to "current" (latest version).

--metadata "json"
: Custom JSON metadata for this instance. Can store any game-specific data like player info, session data, etc.

Output example:

```text
✅ Instance Created Successfully!

📱 Instance Details:
   ID: abc123xyz
   Name: Player Session
   Version: 1.0.0
   H5AppId: game_456
🔗 OneLink URL:
   https://venus.com/play/abc123xyz

💡 Tip: Use this link to share or embed your game instance
```

**patch** - Update an existing instance

`vf instances patch <instanceId> [--name <name>] [--game-version <version>] [--metadata <json>] [--visibility <visibility>]`

Updates properties of an existing instance.

Required Argument:
instanceId
: The ID of the instance to update.

Optional Options:
--name "New Name"
: Update the instance name.

--game-version "version"
: Change the game version this instance points to.

--metadata "json"
: Update the instance metadata (replaces existing metadata).

--visibility "public|unlisted"
: Set instance visibility. "public" makes it discoverable, "unlisted" requires the direct link.

Output example:

```text
✅ Instance Updated Successfully!

📱 Updated Instance Details:
   OneLink: https://venus.com/play/abc123xyz
   ID: abc123xyz
   Name: Updated Session Name
   Visibility: public
   Version: 2.0.0
   Metadata: {
     "userId": "user_123",
     "level": 10
   }
```

**delete** - Delete an instance

`vf instances delete <instanceId>`

Permanently deletes an instance. This action cannot be undone.

Required Argument:
instanceId
: The ID of the instance to delete.

Output example:

```text
⚠️  Warning: You are about to delete an instance
   Instance ID: abc123xyz
   This action cannot be undone!

✅ Instance Deleted Successfully!
   Instance ID: abc123xyz
```

**create-one-link** - Generate a shareable OneLink URL

`vf instances create-one-link <instanceId>`

Generates or regenerates a shareable OneLink URL for an existing instance.

Required Argument:
instanceId
: The ID of the instance to create a OneLink for.

Output example:

```text
✅ One Link Created Successfully!

🔗 OneLink URL:
   https://venus.com/play/abc123xyz

   Instance ID: abc123xyz

💡 Tip: Use this link to share or embed your game instance
```

**help** - Display help information

`vf instances help`

Shows detailed usage information for all instance commands.

Prerequisites:
- User must be logged in via vf login.
- Game must be submitted to Venus (have a venus_game_id).
- Must be run from within the game directory.

Exit Status: 0 on success, 1 on error.

## EXAMPLES

Create and submit a new game:

```bash
vf login
vf create space-shooter --description "Fast-paced space combat" --developer "Game Studio"
cd space-shooter
# ... develop your game ...
vf submit --name "space-shooter" --description "Defend Earth from alien invasion" --category "arcade" --tags "space,action,shooter" --changelog "Initial release"
```

Or create with minimal options:

```bash
vf login
vf create  # Creates a 'pokeseries' project
cd pokeseries
# ... develop your game ...
vf submit --name "My Game" --description "A fun game"
```

Update an existing game:

```bash
cd my-existing-game
# ... make changes ...
vf submit --update-type minor --changelog "Added new levels and improved graphics"
```

Importing an existing HTML 5 game:

```bash
cd my-existing-game
vf init
```

Check authentication:

```bash
vf whoami
```

### Instance Management Examples

List all instances for current game

```bash
cd my-game-directory
vf instances list
# or simply
vf instances
```

Create a basic instance

```bash
cd my-game-directory
vf instances create --name "Player Session"
```

Create an instance with specific version and metadata

```bash
cd my-game-directory
vf instances create --name "Player 123 Game Session" --game-version "1.0.0" --metadata '{"userId":"123","level":5,"coins":1000}'
```

Create an instance for testing a specific version

```bash
cd my-game-directory
vf instances create --name "QA Test Session v2.0" --game-version "2.0.0" --metadata '{"environment":"staging","tester":"qa_team"}'
```

Update instance name and visibility

```bash
vf instances patch abc123xyz --name "Production Player Session" --visibility "public"
```

Update instance to point to a different game version

```bash
vf instances patch abc123xyz --game-version "2.1.0"
```

Update instance metadata (e.g., player progress)

```bash
vf instances patch abc123xyz --metadata '{"userId":"123","level":10,"coins":5000,"achievements":["first_win","level_10"]}'
```

Make an instance unlisted (private)

```bash
vf instances patch abc123xyz --visibility "unlisted"
```

Generate a shareable link for an instance

```bash
vf instances create-one-link abc123xyz
```

Delete an instance

```bash
vf instances delete abc123xyz
```

### Use Case: A/B Testing Different Game Versions

```bash
# Create instance for version A
vf instances create --name "AB-Test-Version-A" --game-version "1.0.0" --metadata '{"variant":"A","features":["feature1","feature2"]}'

# Create instance for version B
vf instances create --name "AB-Test-Version-B" --game-version "1.1.0" --metadata '{"variant":"B","features":["feature1","feature2","feature3"]}'

# Make both public for testing
vf instances patch abc111 --visibility "public"
vf instances patch abc222 --visibility "public"
```
