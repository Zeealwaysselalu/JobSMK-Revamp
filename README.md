# JBP JobSMK API

 Job Board Platform API

## Overview

This is the backend API for the Job Board Platform . It is built using Node.js, TypeScript, Express, and uses Prisma as the ORM with a PostgreSQL database.

## Prerequisites

- Node.js
- PostgreSQL database

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

## Environment Setup

Create a `.env` file in the root directory and configure your environment variables. You can use the provided `.env.example` if available. Ensure your database connection string is properly configured.

## Database Setup

This project uses Prisma ORM. To set up your database, run the following commands:

```bash
# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# (Optional) Seed the database
npm run prisma:seed
```

## Running the Application

### Development

```bash
npm run dev
```

or using tsx:

```bash
npm run dev:tsx
```

### Production

```bash
npm run build
npm start
```

## Available Scripts

- `npm run dev` - Start the development server using nodemon
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Start the built application
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run pending migrations
- `npm run prisma:studio` - Open Prisma Studio to view and edit data

## Want to contribute?

We welcome contributions! To keep our workflow organized, please follow our branch naming conventions and Pull Request (PR) guidelines below.

### Branch Naming Convention

Before creating a Pull Request, ensure your branch name matches the context of your work. Use the format: prefix/short-description (kebab-case).

- feature/ or feat/ : Adding a new feature (Example: feature/auth-google-login)

- fix/ : Fixing a bug or error (Example: fix/login-token-expired)

- hotfix/ : Urgent fixes directly for production (Example: hotfix/security-cors-issue)

- refactor/ : Code refactoring without changing functionality (Example: refactor/user-service-structure)

- chore/ : Maintenance tasks, dependency updates, configs (Example: chore/update-prisma-version)

- docs/ : Updating documentation like this README (Example: docs/update-api-endpoints)

### Contribution Workflow

1. Fork the repository and clone it to your local machine.
2. Create a new branch following the naming convention: `git checkout -b feature/your-awesome-feature`
3. Make your changes and commit them (make sure your commit messages are descriptive).
4. Push to your branch: `git push origin feature/your-awesome-feature`
5. Open a Pull Request (PR) to the main (or develop) branch. Please provide a clear description of the changes you made in the PR description.
