import { Type, type Static } from '@sinclair/typebox';

export const HealthResponse = Type.Object({ status: Type.Literal('ok'), uptimeSeconds: Type.Number() });

export const ReadyCheck = Type.Object({ ok: Type.Boolean(), detail: Type.Optional(Type.String()) });
export const ReadyResponse = Type.Object({
  status: Type.Union([Type.Literal('ready'), Type.Literal('not_ready')]),
  checks: Type.Record(Type.String(), ReadyCheck),
});
export type ReadyResponse = Static<typeof ReadyResponse>;
