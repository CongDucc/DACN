# Shared Libraries

This directory contains **shared utilities, hooks, and configurations** used across the application.

## Structure

```
lib/
├── hooks/          # Global custom React hooks
├── contexts/       # React Context providers
├── utils/          # Utility functions
├── api/            # API client & fetch helpers
├── constants/      # Global constants
└── validations/    # Validation schemas (Zod, Yup)
```

## Usage

### Hooks
```typescript
import { useDebounce, useLocalStorage } from '@/lib/hooks';
```

### API Client
```typescript
import { api } from '@/lib/api';

const data = await api.get('/products');
```

### Utils
```typescript
import { formatCurrency, formatDate } from '@/lib/utils';
```

### Constants
```typescript
import { API_BASE_URL, APP_NAME } from '@/lib/constants';
```

## Guidelines

1. **Keep it generic**: Only shared/reusable code goes here
2. **Document well**: Add JSDoc comments for all exports
3. **Test thoroughly**: Shared code should be well-tested
4. **Type everything**: Full TypeScript coverage
