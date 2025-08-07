# 3. Use Typescript

Date: 2025-06-02

## Status

Accepted

## Context

Need type safety across electron's multi-process architecture.

## Decision

Use TypeScript for all code(main, preload, renderer)

## Consequences

- ✅ Type safety across IPC boundaries
- ✅ Better IDE support
- ✅ Catch errors at compile time
- ❌ Additional Build Complexity
