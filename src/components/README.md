# Shared UI Components

This directory contains **reusable UI components** used across the application.

## Structure

```
components/
├── ui/            # Base UI components (shadcn/ui style)
│   ├── button.tsx
│   ├── input.tsx
│   ├── card.tsx
│   ├── table.tsx
│   └── ...
├── layout/        # Layout components
│   ├── header.tsx
│   ├── sidebar.tsx
│   └── footer.tsx
└── common/        # Common reusable components
    ├── loading.tsx
    ├── error-boundary.tsx
    └── ...
```

## Guidelines

1. **Generic & Reusable**: Components should work in any context
2. **Composable**: Use compound component pattern
3. **Accessible**: Follow WCAG guidelines
4. **Documented**: Add Storybook stories if possible
5. **Typed**: Full TypeScript prop types

## Example

```typescript
import { Button, Card, Input } from '@/components/ui';

export function MyFeature() {
  return (
    <Card>
      <Input placeholder="Search..." />
      <Button>Submit</Button>
    </Card>
  );
}
```
