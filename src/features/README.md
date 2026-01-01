# Features

This directory contains all **frontend feature modules**. Each feature is self-contained with its own components, hooks, types, and utilities.

## Structure

```
features/
├── dashboard/        # Dashboard feature
├── products/         # Product management
├── orders/           # Order management
├── inventory/        # Inventory management
├── customers/        # Customer management
├── suppliers/        # Supplier management
└── auth/            # Authentication
```

## Feature Template

Each feature should follow this structure:

```
feature-name/
├── components/      # Feature-specific components
├── hooks/          # Feature-specific hooks
├── types/          # Feature-specific TypeScript types
├── utils/          # Feature-specific utility functions
├── constants/      # Feature-specific constants
├── data/           # Mock data (for development)
├── index.ts        # Public API exports
└── FeatureName.tsx # Main feature component
```

## Guidelines

1. **Keep features isolated**: Each feature should be independent
2. **Use barrel exports**: Export public API through `index.ts`
3. **Import from shared**: Use `@/components`, `@/lib`, `@/types` for shared code
4. **Co-locate related code**: Keep related files close together
