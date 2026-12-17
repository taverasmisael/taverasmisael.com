import { map, pipe, sort } from "rambda";

export const shuffle = <T>(arr: T[]): T[] =>
  pipe(
    arr,
    map(v => ({ order: Math.random(), v })),
    sort((a, b) => a.order - b.order),
    map(({ v }) => v),
  );
