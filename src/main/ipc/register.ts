import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import type { ZodSchema } from 'zod'
import { toWireError } from '../util/errors'

export type Handler<I, O> = (input: I, event: IpcMainInvokeEvent) => Promise<O> | O

export function registerHandler<I, O>(
  channel: string,
  schema: ZodSchema<I> | null,
  handler: Handler<I, O>
): void {
  ipcMain.handle(channel, async (event, raw: unknown) => {
    try {
      const input = (schema ? schema.parse(raw) : raw) as I
      return await handler(input, event)
    } catch (e) {
      const wire = toWireError(e)
      return { __error: wire }
    }
  })
}

export function wrapResult<T>(value: T): { __ok: T } {
  return { __ok: value }
}