/**
 * Queue implementation for managing user message flow (FIFO)
 * Ensures first question asked is responded to first
 */

export interface QueueItem<T> {
  id: string;
  data: T;
  timestamp: number;
  priority?: number;
}

export class MessageQueue<T> {
  private items: QueueItem<T>[] = [];
  private processing = false;

  /**
   * Add a message to the queue (enqueue)
   */
  enqueue(data: T, priority: number = 0): string {
    const id = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const item: QueueItem<T> = {
      id,
      data,
      timestamp: Date.now(),
      priority
    };

    // Insert based on priority (higher priority first)
    if (priority > 0) {
      const insertIndex = this.items.findIndex(item => (item.priority || 0) < priority);
      if (insertIndex === -1) {
        this.items.push(item);
      } else {
        this.items.splice(insertIndex, 0, item);
      }
    } else {
      this.items.push(item);
    }

    return id;
  }

  /**
   * Remove and return the first message from the queue (dequeue)
   */
  dequeue(): QueueItem<T> | null {
    if (this.isEmpty()) {
      return null;
    }
    return this.items.shift() || null;
  }

  /**
   * Peek at the first message without removing it
   */
  peek(): QueueItem<T> | null {
    if (this.isEmpty()) {
      return null;
    }
    return this.items[0];
  }

  /**
   * Check if queue is empty
   */
  isEmpty(): boolean {
    return this.items.length === 0;
  }

  /**
   * Get queue size
   */
  size(): number {
    return this.items.length;
  }

  /**
   * Clear all items from queue
   */
  clear(): void {
    this.items = [];
  }

  /**
   * Get all items in queue (for debugging)
   */
  getAllItems(): QueueItem<T>[] {
    return [...this.items];
  }

  /**
   * Remove a specific item by ID
   */
  removeById(id: string): boolean {
    const index = this.items.findIndex(item => item.id === id);
    if (index !== -1) {
      this.items.splice(index, 1);
      return true;
    }
    return false;
  }

  /**
   * Check if processing is active
   */
  isProcessing(): boolean {
    return this.processing;
  }

  /**
   * Set processing status
   */
  setProcessing(status: boolean): void {
    this.processing = status;
  }
}

// Export a singleton instance for global message queue
export const globalMessageQueue = new MessageQueue<any>(); 