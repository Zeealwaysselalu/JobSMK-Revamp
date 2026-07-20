# jbp-api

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
