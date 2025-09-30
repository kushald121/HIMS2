// lib/utils/logger.ts
export enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN',
  INFO = 'INFO',
  DEBUG = 'DEBUG',
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  userId?: string;
  userRole?: string;
  action?: string;
  resource?: string;
  ip?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';

  private formatMessage(entry: LogEntry): string {
    const { timestamp, level, message, userId, userRole, action, resource } = entry;
    let formatted = `[${timestamp}] [${level}] ${message}`;
    
    if (userId) {
      formatted += ` | User: ${userId}`;
    }
    
    if (userRole) {
      formatted += ` | Role: ${userRole}`;
    }
    
    if (action) {
      formatted += ` | Action: ${action}`;
    }
    
    if (resource) {
      formatted += ` | Resource: ${resource}`;
    }
    
    return formatted;
  }

  private createLogEntry(
    level: LogLevel,
    message: string,
    metadata?: Partial<LogEntry>
  ): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...metadata,
    };
  }

  error(message: string, metadata?: Partial<LogEntry>): void {
    const entry = this.createLogEntry(LogLevel.ERROR, message, metadata);
    console.error(this.formatMessage(entry));
    
    // In production, you might want to send to external logging service
    if (!this.isDevelopment) {
      this.saveToDatabase(entry);
    }
  }

  warn(message: string, metadata?: Partial<LogEntry>): void {
    const entry = this.createLogEntry(LogLevel.WARN, message, metadata);
    console.warn(this.formatMessage(entry));
  }

  info(message: string, metadata?: Partial<LogEntry>): void {
    const entry = this.createLogEntry(LogLevel.INFO, message, metadata);
    console.info(this.formatMessage(entry));
  }

  debug(message: string, metadata?: Partial<LogEntry>): void {
    if (this.isDevelopment) {
      const entry = this.createLogEntry(LogLevel.DEBUG, message, metadata);
      console.debug(this.formatMessage(entry));
    }
  }

  // Audit logging for security-sensitive operations
  audit(action: string, resource: string, metadata?: Partial<LogEntry>): void {
    const entry = this.createLogEntry(
      LogLevel.INFO,
      `Audit: ${action} on ${resource}`,
      { action, resource, ...metadata }
    );
    
    console.info(this.formatMessage(entry));
    this.saveToDatabase(entry);
  }

  private async saveToDatabase(entry: LogEntry): Promise<void> {
    try {
      // In a real application, save to your logging database
      // For now, we'll just use console in production too
      if (!this.isDevelopment) {
        console.log('LOG_ENTRY:', JSON.stringify(entry));
      }
    } catch (error) {
      console.error('Failed to save log entry:', error);
    }
  }
}

export const logger = new Logger();

// Convenience functions for common log patterns
export function logAuthEvent(
  action: string,
  userId?: string,
  userRole?: string,
  success: boolean = true,
  ip?: string,
  userAgent?: string
): void {
  const level = success ? LogLevel.INFO : LogLevel.WARN;
  const message = `Auth ${action}: ${success ? 'Success' : 'Failed'}`;
  
  logger.audit(action, 'authentication', {
    userId,
    userRole,
    ip,
    userAgent,
    metadata: { success },
  });
}

export function logApiRequest(
  method: string,
  path: string,
  userId?: string,
  userRole?: string,
  ip?: string,
  userAgent?: string
): void {
  logger.info(`API Request: ${method} ${path}`, {
    userId,
    userRole,
    action: 'api_request',
    resource: path,
    ip,
    userAgent,
    metadata: { method },
  });
}

export function logError(
  error: Error,
  context?: string,
  userId?: string,
  userRole?: string
): void {
  logger.error(`${context ? `${context}: ` : ''}${error.message}`, {
    userId,
    userRole,
    metadata: {
      stack: error.stack,
      context,
    },
  });
}