/**
 * Graph Traversal (BFS) implementation for modeling potential dialogue paths
 * Used internally for modeling potential dialogue paths during AI logic simulation in development/testing
 */

export interface DialogueNode {
  id: string;
  content: string;
  type: 'user_input' | 'ai_response' | 'system_prompt' | 'error' | 'decision_point';
  metadata?: {
    confidence?: number;
    responseTime?: number;
    tokens?: number;
    context?: any;
  };
  children: string[]; // IDs of child nodes
  parent?: string; // ID of parent node
}

export interface DialoguePath {
  pathId: string;
  nodes: DialogueNode[];
  totalTokens: number;
  responseTime: number;
  confidence: number;
  timestamp: number;
}

export class DialogueGraph {
  private nodes: Map<string, DialogueNode> = new Map();
  private rootNodeId: string | null = null;

  /**
   * Add a node to the graph
   */
  addNode(node: DialogueNode): void {
    this.nodes.set(node.id, node);
    if (!this.rootNodeId) {
      this.rootNodeId = node.id;
    }
  }

  /**
   * Get a node by ID
   */
  getNode(id: string): DialogueNode | undefined {
    return this.nodes.get(id);
  }

  /**
   * Add an edge between two nodes
   */
  addEdge(fromId: string, toId: string): boolean {
    const fromNode = this.nodes.get(fromId);
    const toNode = this.nodes.get(toId);

    if (!fromNode || !toNode) {
      return false;
    }

    if (!fromNode.children.includes(toId)) {
      fromNode.children.push(toId);
    }

    toNode.parent = fromId;
    return true;
  }

  /**
   * Get all children of a node
   */
  getChildren(nodeId: string): DialogueNode[] {
    const node = this.nodes.get(nodeId);
    if (!node) return [];

    return node.children
      .map(childId => this.nodes.get(childId))
      .filter((node): node is DialogueNode => node !== undefined);
  }

  /**
   * Get parent of a node
   */
  getParent(nodeId: string): DialogueNode | undefined {
    const node = this.nodes.get(nodeId);
    if (!node?.parent) return undefined;

    return this.nodes.get(node.parent);
  }

  /**
   * Breadth-First Search traversal
   */
  bfs(startNodeId: string, maxDepth: number = 10): DialoguePath[] {
    const paths: DialoguePath[] = [];
    const queue: Array<{ nodeId: string; path: string[]; depth: number }> = [];
    const visited = new Set<string>();

    queue.push({ nodeId: startNodeId, path: [startNodeId], depth: 0 });
    visited.add(startNodeId);

    while (queue.length > 0) {
      const { nodeId, path, depth } = queue.shift()!;
      const currentNode = this.nodes.get(nodeId);

      if (!currentNode) continue;

      // Create a path if we've reached a leaf node or max depth
      if (currentNode.children.length === 0 || depth >= maxDepth) {
        const pathNodes = path
          .map(id => this.nodes.get(id))
          .filter((node): node is DialogueNode => node !== undefined);

        const totalTokens = pathNodes.reduce((sum, node) => sum + (node.metadata?.tokens || 0), 0);
        const responseTime = pathNodes.reduce((sum, node) => sum + (node.metadata?.responseTime || 0), 0);
        const confidence = pathNodes.length > 0 
          ? pathNodes.reduce((sum, node) => sum + (node.metadata?.confidence || 0), 0) / pathNodes.length 
          : 0;

        paths.push({
          pathId: `path_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          nodes: pathNodes,
          totalTokens,
          responseTime,
          confidence,
          timestamp: Date.now()
        });
      }

      // Add children to queue
      for (const childId of currentNode.children) {
        if (!visited.has(childId)) {
          visited.add(childId);
          queue.push({
            nodeId: childId,
            path: [...path, childId],
            depth: depth + 1
          });
        }
      }
    }

    return paths;
  }

  /**
   * Find all possible dialogue paths from root
   */
  getAllDialoguePaths(maxDepth: number = 10): DialoguePath[] {
    if (!this.rootNodeId) return [];
    return this.bfs(this.rootNodeId, maxDepth);
  }

  /**
   * Find the most confident dialogue path
   */
  getMostConfidentPath(maxDepth: number = 10): DialoguePath | null {
    const paths = this.getAllDialoguePaths(maxDepth);
    if (paths.length === 0) return null;

    return paths.reduce((best, current) => 
      current.confidence > best.confidence ? current : best
    );
  }

  /**
   * Find the fastest dialogue path
   */
  getFastestPath(maxDepth: number = 10): DialoguePath | null {
    const paths = this.getAllDialoguePaths(maxDepth);
    if (paths.length === 0) return null;

    return paths.reduce((best, current) => 
      current.responseTime < best.responseTime ? current : best
    );
  }

  /**
   * Find the most efficient path (lowest tokens)
   */
  getMostEfficientPath(maxDepth: number = 10): DialoguePath | null {
    const paths = this.getAllDialoguePaths(maxDepth);
    if (paths.length === 0) return null;

    return paths.reduce((best, current) => 
      current.totalTokens < best.totalTokens ? current : best
    );
  }

  /**
   * Get all nodes of a specific type
   */
  getNodesByType(type: DialogueNode['type']): DialogueNode[] {
    return Array.from(this.nodes.values()).filter(node => node.type === type);
  }

  /**
   * Get the graph structure as a tree
   */
  getGraphTree(): any {
    if (!this.rootNodeId) return null;

    const buildTree = (nodeId: string): any => {
      const node = this.nodes.get(nodeId);
      if (!node) return null;

      return {
        id: node.id,
        content: node.content,
        type: node.type,
        metadata: node.metadata,
        children: node.children.map(childId => buildTree(childId)).filter(Boolean)
      };
    };

    return buildTree(this.rootNodeId);
  }

  /**
   * Clear all nodes
   */
  clear(): void {
    this.nodes.clear();
    this.rootNodeId = null;
  }

  /**
   * Get total number of nodes
   */
  getNodeCount(): number {
    return this.nodes.size;
  }

  /**
   * Check if graph is empty
   */
  isEmpty(): boolean {
    return this.nodes.size === 0;
  }
}

// Export a singleton instance for global dialogue graph
export const globalDialogueGraph = new DialogueGraph();

// Utility function to create a dialogue node
export function createDialogueNode(
  content: string,
  type: DialogueNode['type'],
  metadata?: DialogueNode['metadata']
): DialogueNode {
  return {
    id: `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    content,
    type,
    metadata,
    children: []
  };
}

// Utility function to simulate dialogue path
export function simulateDialoguePath(
  userInput: string,
  aiResponse: string,
  confidence: number = 0.8,
  responseTime: number = 1000,
  tokens: number = 150
): DialoguePath {
  const userNode = createDialogueNode(userInput, 'user_input');
  const aiNode = createDialogueNode(aiResponse, 'ai_response', {
    confidence,
    responseTime,
    tokens
  });

  globalDialogueGraph.addNode(userNode);
  globalDialogueGraph.addNode(aiNode);
  globalDialogueGraph.addEdge(userNode.id, aiNode.id);

  return {
    pathId: `sim_path_${Date.now()}`,
    nodes: [userNode, aiNode],
    totalTokens: tokens,
    responseTime,
    confidence,
    timestamp: Date.now()
  };
} 