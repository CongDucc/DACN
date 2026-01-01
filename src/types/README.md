# TypeScript Types

This directory contains **shared TypeScript types** used across frontend and backend.

## Structure

```
types/
├── api/           # API request/response types
│   ├── requests.ts
│   └── responses.ts
├── models/        # Database model types
│   ├── user.ts
│   ├── product.ts
│   └── ...
└── index.ts       # Global type exports
```

## Usage

```typescript
import type { User, Product } from '@/types/models';
import type { ApiResponse, PaginationParams } from '@/types/api';
```

## Guidelines

1. **Use `type` over `interface`** for simple types
2. **Use `interface`** for objects that might be extended
3. **Export everything** through barrel files
4. **Sync with Prisma**: Generate types from schema when possible
5. **Document complex types**: Add JSDoc comments
