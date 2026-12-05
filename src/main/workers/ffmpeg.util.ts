import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import ffmpegPath from 'ffmpeg-static'
import ffprobePath from 'ffprobe-static'

const execFileAsync = promisify(execFile)

export function resolveFfmpeg(): string | null {
  return typeof ffmpegPath === 'string' ? ffmpegPath : null
}

export function resolveFfprobe(): string | null {
  // ffprobe-static default export shape varies between versions
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = (ffprobePath as any)?.path ?? ffprobePath
  return typeof p === 'string' ? p : null
}

export interface VideoProbe {
  width: number | null
  height: number | null
  durationMs: number | null
}

export async function probeVideo(path: string): Promise<VideoProbe> {
  const probe = resolveFfprobe()
  if (!probe) return { width: null, height: null, durationMs: null }
  try {
    const { stdout } = await execFileAsync(probe, [
      '-v',
      'error',
      '-print_format',
      'json',
      '-show_streams',
      '-show_format',
      path
    ])
    const data = JSON.parse(stdout) as {
      streams?: Array<{ codec_type?: string; width?: number; height?: number }>
      format?: { duration?: string }
    }
    const videoStream = (data.streams ?? []).find((s) => s.codec_type === 'video')
    const width = videoStream?.width ?? null
    const height = videoStream?.height ?? null
    const durationSec = data.format?.duration ? Number(data.format.duration) : null
    const durationMs = durationSec !== null && Number.isFinite(durationSec) ? Math.round(durationSec * 1000) : null
    return { width, height, durationMs }
  } catch {
    return { width: null, height: null, durationMs: null }
  }
}

export async function extractFrameJpeg(inputPath: string, outputPath: string, atSeconds = 1): Promise<boolean> {
  const ff = resolveFfmpeg()
  if (!ff) return false
  try {
    await execFileAsync(ff, [
      '-y',
      '-ss',
      String(atSeconds),
      '-i',
      inputPath,
      '-frames:v',
      '1',
      '-q:v',
      '3',
      outputPath
    ])
    return true
  } catch {
    return false
  }
}

export async function makeImageThumb(inputPath: string, outputPath: string, size = 320): Promise<boolean> {
  const ff = resolveFfmpeg()
  if (!ff) return false
  try {
    await execFileAsync(ff, [
      '-y',
      '-i',
      inputPath,
      '-vf',
      `scale=${size}:-1:force_original_aspect_ratio=decrease`,
      '-q:v',
      '4',
      outputPath
    ])
    return true
  } catch {
    return false
  }
}