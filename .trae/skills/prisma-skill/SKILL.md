---
name: prisma-skills
description: Complete Prisma ORM skill collection that automatically routes to the appropriate sub-skill based on your task. Master skill for all Prisma-related operations including CLI commands, client API, database setup, driver adapters, Prisma Postgres, and version upgrades.
license: MIT
metadata:
  author: prisma-skills
  version: "1.0.0"
  subskills:
    - prisma-cli
    - prisma-client-api
    - prisma-database-setup
    - prisma-driver-adapter-implementation
    - prisma-postgres
    - prisma-postgres-setup
    - prisma-upgrade-v7
---

# Prisma Skills Collection

Complete Prisma ORM skill collection for database operations, migrations, client API, and database setup.

## When to Apply

Use this master skill when:
- Working with Prisma ORM in any capacity
- Setting up new Prisma projects
- Migrating between Prisma versions
- Configuring database connections
- Writing database queries
- Managing migrations
- Troubleshooting Prisma issues

## Available Sub-Skills

This master skill automatically routes to the appropriate sub-skill based on your task:

### Core Prisma Skills

1. **prisma-cli** - Prisma CLI commands reference
   - When to use: Running Prisma CLI commands (`prisma init`, `prisma generate`, `prisma migrate`, etc.)
   - Covers: Project setup, client generation, migrations, database operations, utility commands

2. **prisma-client-api** - Prisma Client API reference
   - When to use: Writing database queries with Prisma Client
   - Covers: CRUD operations, filtering, relations, transactions, raw SQL

3. **prisma-database-setup** - Database configuration guides
   - When to use: Setting up database connections and providers
   - Covers: PostgreSQL, MySQL, SQLite, MongoDB, SQL Server, CockroachDB, Prisma Postgres

4. **prisma-driver-adapter-implementation** - Driver adapter implementation
   - When to use: Implementing custom Prisma 7 driver adapters
   - Covers: SqlDriverAdapter interface, transactions, error handling, testing

5. **prisma-postgres** - Prisma Postgres cloud database
   - When to use: Working with Prisma Postgres (managed PostgreSQL)
   - Covers: Console, create-db CLI, Management API, connection management

6. **prisma-postgres-setup** - Prisma Postgres setup workflow
   - When to use: Provisioning new Prisma Postgres databases
   - Covers: Authentication, region selection, project creation, local setup

7. **prisma-upgrade-v7** - Upgrade to Prisma v7
   - When to use: Migrating from Prisma v6 to v7
   - Covers: Breaking changes, driver adapters, ESM support, configuration changes

## Skill Routing Logic

This master skill automatically determines which sub-skill to load based on your query:

### CLI Operations → prisma-cli
- Keywords: `prisma init`, `prisma generate`, `prisma migrate`, `prisma db`, `prisma studio`, CLI commands
- Examples:
  - "How do I run prisma migrate?"
  - "What does prisma generate do?"
  - "Initialize a Prisma project"

### Client API Usage → prisma-client-api
- Keywords: `findMany`, `create`, `update`, `delete`, query, filter, relation, transaction
- Examples:
  - "How do I query users with Prisma?"
  - "Write a transaction with Prisma"
  - "Filter records by date"

### Database Configuration → prisma-database-setup
- Keywords: `database setup`, `connection string`, `provider`, `datasource`, `.env`
- Examples:
  - "How do I connect Prisma to PostgreSQL?"
  - "Configure MySQL with Prisma"
  - "Setup SQLite database"

### Driver Adapter Implementation → prisma-driver-adapter-implementation
- Keywords: `driver adapter`, `SqlDriverAdapter`, `custom adapter`, `implement adapter`
- Examples:
  - "Implement a Prisma driver adapter"
  - "Create custom adapter for my database"
  - "SqlDriverAdapter interface"

### Prisma Postgres Operations → prisma-postgres
- Keywords: `prisma postgres`, `create-db`, `management api`, `console`, `cloud database`
- Examples:
  - "Use Prisma Postgres"
  - "Create a database with create-db"
  - "Management API for Prisma Postgres"

### Prisma Postgres Setup → prisma-postgres-setup
- Keywords: `setup prisma postgres`, `provision database`, `connect project`, `new project`
- Examples:
  - "Set up a new Prisma Postgres database"
  - "Connect my project to Prisma Postgres"
  - "Get a Prisma Postgres connection string"

### Version Upgrade → prisma-upgrade-v7
- Keywords: `upgrade`, `migrate`, `v6 to v7`, `prisma 7`, `breaking changes`
- Examples:
  - "Upgrade to Prisma 7"
  - "Migrate from Prisma 6 to 7"
  - "Prisma v7 breaking changes"

## Quick Reference

### Common Tasks and Their Skills

| Task | Skill | Command/Method |
|------|-------|----------------|
| Initialize project | prisma-cli | `prisma init` |
| Generate client | prisma-cli | `prisma generate` |
| Create migration | prisma-cli | `prisma migrate dev` |
| Query data | prisma-client-api | `prisma.user.findMany()` |
| Setup PostgreSQL | prisma-database-setup | Configure datasource |
| Create Prisma Postgres | prisma-postgres-setup | Management API |
| Upgrade to v7 | prisma-upgrade-v7 | Update packages & config |

## How This Skill Works

1. **Automatic Routing**: When you mention Prisma-related tasks, this skill analyzes your query to determine which sub-skill is most relevant.

2. **Context Awareness**: The skill considers:
   - Keywords in your query
   - Task type (setup, query, migration, etc.)
   - Database provider mentioned
   - Version-specific concerns

3. **Seamless Experience**: You don't need to know which specific skill to use — just ask your Prisma question, and this skill will route you to the right place.

## Examples

### Example 1: Setting up a new project
**User**: "I want to set up Prisma with PostgreSQL"
**Routing**: prisma-database-setup → prisma-cli

### Example 2: Writing queries
**User**: "How do I find all users created in the last week?"
**Routing**: prisma-client-api

### Example 3: Creating a Prisma Postgres database
**User**: "Create a new Prisma Postgres database for my project"
**Routing**: prisma-postgres-setup → prisma-postgres

### Example 4: Upgrading version
**User**: "I need to upgrade from Prisma 6 to 7"
**Routing**: prisma-upgrade-v7

### Example 5: Running migrations
**User**: "How do I apply pending migrations in production?"
**Routing**: prisma-cli

### Example 6: Implementing custom adapter
**User**: "I need to implement a driver adapter for my database"
**Routing**: prisma-driver-adapter-implementation

## Best Practices

1. **Start Here**: Always begin with this skill when working with Prisma
2. **Be Specific**: Include details about your task (database type, version, operation)
3. **Follow the Flow**: Let the skill guide you to the appropriate sub-skill
4. **Check Dependencies**: Some skills depend on others (e.g., setup before querying)

## Integration Notes

- All sub-skills work together seamlessly
- Context is preserved when switching between skills
- Common patterns are shared across skills
- Version-specific guidance is clearly marked

## Getting Started

Just ask about your Prisma task! This skill will automatically route you to the most relevant sub-skill with detailed guidance and examples.

**Example prompts:**
- "How do I set up Prisma with MySQL?"
- "Write a query to find users by email"
- "Create a migration for a new table"
- "Upgrade my project to Prisma 7"
- "Set up a Prisma Postgres database"

## Reference Files

This master skill provides routing to all sub-skills. For detailed documentation, see:

- `skills/prisma-cli/` - CLI command reference
- `skills/prisma-client-api/` - Client API documentation
- `skills/prisma-database-setup/` - Database setup guides
- `skills/prisma-driver-adapter-implementation/` - Adapter implementation guide
- `skills/prisma-postgres/` - Prisma Postgres operations
- `skills/prisma-postgres-setup/` - Prisma Postgres setup workflow
- `skills/prisma-upgrade-v7/` - Version upgrade guide
