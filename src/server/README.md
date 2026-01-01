# Server (Backend)

This directory contains all **server-side logic** for the application. This code runs only on the server.

## Structure

```
server/
├── config/          # Server configuration
├── db/             # Database clients
├── services/       # Business logic layer
├── repositories/   # Data access layer
├── middlewares/    # Server middlewares
├── utils/          # Server utilities
└── types/          # Server-specific types
```

## Layers

### 1. Repositories (Data Access Layer)
- Direct interaction with database (Prisma)
- CRUD operations
- Database queries

### 2. Services (Business Logic Layer)
- Business rules and logic
- Calls repositories
- Transaction management
- Data transformation

### 3. API Routes (`/app/api`)
- HTTP request handlers
- Calls services
- Request validation
- Response formatting

## Data Flow

```
API Route → Service → Repository → Prisma → Database
```

## Guidelines

1. **Server-only code**: Never import server code in client components
2. **Use 'use server'**: Mark server actions with directive
3. **Type safety**: Use TypeScript for all server code
4. **Error handling**: Use try-catch and proper error responses
5. **Validation**: Validate inputs in middlewares/services
