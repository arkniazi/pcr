import fs from 'fs'
import path from 'path'

const LOG_FILE = path.join(process.cwd(), 'debug.log')

export interface LogEntry {
  timestamp: string
  level: 'INFO' | 'ERROR' | 'DEBUG'
  source: string
  message: string
  data?: any
}

export class Logger {
  static log(level: LogEntry['level'], source: string, message: string, data?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      source,
      message,
      data: data ? JSON.stringify(data, null, 2) : undefined
    }

    // Console log for immediate visibility
    const consoleMessage = `[${entry.timestamp}] ${level} ${source}: ${message}`
    if (level === 'ERROR') {
      console.error(consoleMessage, data || '')
    } else {
      console.log(consoleMessage, data || '')
    }

    // File log for persistence
    try {
      const logLine = `${entry.timestamp} [${level}] ${source}: ${message}\n${data ? JSON.stringify(data, null, 2) + '\n' : ''}\n`
      fs.appendFileSync(LOG_FILE, logLine)
    } catch (error) {
      console.error('Failed to write to log file:', error)
    }
  }

  static info(source: string, message: string, data?: any) {
    this.log('INFO', source, message, data)
  }

  static error(source: string, message: string, data?: any) {
    this.log('ERROR', source, message, data)
  }

  static debug(source: string, message: string, data?: any) {
    this.log('DEBUG', source, message, data)
  }

  static clearLogs() {
    try {
      fs.writeFileSync(LOG_FILE, '')
      console.log('Debug log cleared')
    } catch (error) {
      console.error('Failed to clear log file:', error)
    }
  }
}