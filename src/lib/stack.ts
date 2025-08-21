/**
 * Stack implementation for debugging and error tracing
 * Used to trace recursive error stack traces and call structure of LLM API responses
 */

export interface StackFrame {
  functionName: string;
  fileName: string;
  lineNumber: number;
  columnNumber: number;
  timestamp: number;
  context?: any;
}

export interface ErrorTrace {
  errorId: string;
  errorMessage: string;
  stackFrames: StackFrame[];
  timestamp: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export class DebugStack {
  private frames: StackFrame[] = [];
  private errorTraces: ErrorTrace[] = [];
  private maxFrames: number = 100;
  private maxErrorTraces: number = 50;

  /**
   * Push a new frame onto the stack
   */
  pushFrame(frame: Omit<StackFrame, 'timestamp'>): void {
    const newFrame: StackFrame = {
      ...frame,
      timestamp: Date.now()
    };

    this.frames.push(newFrame);

    // Maintain max frames limit
    if (this.frames.length > this.maxFrames) {
      this.frames.shift();
    }
  }

  /**
   * Pop the top frame from the stack
   */
  popFrame(): StackFrame | null {
    if (this.isEmpty()) {
      return null;
    }
    return this.frames.pop() || null;
  }

  /**
   * Peek at the top frame without removing it
   */
  peekFrame(): StackFrame | null {
    if (this.isEmpty()) {
      return null;
    }
    return this.frames[this.frames.length - 1];
  }

  /**
   * Get current stack depth
   */
  getDepth(): number {
    return this.frames.length;
  }

  /**
   * Check if stack is empty
   */
  isEmpty(): boolean {
    return this.frames.length === 0;
  }

  /**
   * Clear all frames
   */
  clearFrames(): void {
    this.frames = [];
  }

  /**
   * Get all frames (for debugging)
   */
  getAllFrames(): StackFrame[] {
    return [...this.frames];
  }

  /**
   * Add an error trace
   */
  addErrorTrace(error: Error, severity: ErrorTrace['severity'] = 'medium', context?: any): string {
    const errorId = `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Parse error stack
    const stackFrames: StackFrame[] = [];
    if (error.stack) {
      const lines = error.stack.split('\n').slice(1); // Skip first line (error message)
      for (const line of lines) {
        const match = line.match(/at\s+(.+?)\s+\((.+?):(\d+):(\d+)\)/);
        if (match) {
          stackFrames.push({
            functionName: match[1].trim(),
            fileName: match[2].trim(),
            lineNumber: parseInt(match[3]),
            columnNumber: parseInt(match[4]),
            timestamp: Date.now(),
            context
          });
        }
      }
    }

    const errorTrace: ErrorTrace = {
      errorId,
      errorMessage: error.message,
      stackFrames,
      timestamp: Date.now(),
      severity
    };

    this.errorTraces.push(errorTrace);

    // Maintain max error traces limit
    if (this.errorTraces.length > this.maxErrorTraces) {
      this.errorTraces.shift();
    }

    return errorId;
  }

  /**
   * Get all error traces
   */
  getErrorTraces(): ErrorTrace[] {
    return [...this.errorTraces];
  }

  /**
   * Get error traces by severity
   */
  getErrorTracesBySeverity(severity: ErrorTrace['severity']): ErrorTrace[] {
    return this.errorTraces.filter(trace => trace.severity === severity);
  }

  /**
   * Clear all error traces
   */
  clearErrorTraces(): void {
    this.errorTraces = [];
  }

  /**
   * Get stack trace as formatted string
   */
  getStackTrace(): string {
    return this.frames
      .map((frame, index) => {
        const indent = '  '.repeat(index);
        return `${indent}at ${frame.functionName} (${frame.fileName}:${frame.lineNumber}:${frame.columnNumber})`;
      })
      .join('\n');
  }

  /**
   * Get error traces as formatted string
   */
  getErrorTracesString(): string {
    return this.errorTraces
      .map(trace => {
        const severity = `[${trace.severity.toUpperCase()}]`;
        const time = new Date(trace.timestamp).toISOString();
        const frames = trace.stackFrames
          .map(frame => `  at ${frame.functionName} (${frame.fileName}:${frame.lineNumber}:${frame.columnNumber})`)
          .join('\n');
        
        return `${severity} ${time} - ${trace.errorMessage}\n${frames}`;
      })
      .join('\n\n');
  }
}

// Export a singleton instance for global debug stack
export const globalDebugStack = new DebugStack();

// Utility function to capture current stack trace
export function captureStackTrace(functionName: string, fileName: string, lineNumber: number, columnNumber: number, context?: any): void {
  globalDebugStack.pushFrame({
    functionName,
    fileName,
    lineNumber,
    columnNumber,
    context
  });
}

// Utility function to log error with stack trace
export function logError(error: Error, severity: ErrorTrace['severity'] = 'medium', context?: any): string {
  return globalDebugStack.addErrorTrace(error, severity, context);
} 