import { create } from 'zustand';
import { MenuNode, MenuButton, MenuEdge, MenuTree } from '../types/menu';

interface HistoryEntry {
  tree: MenuTree;
}

interface MenuState {
  tree: MenuTree;
  selectedNodeId: string | null;
  selectedButtonId: string | null;
  history: HistoryEntry[];
  historyIndex: number;

  // Menu CRUD
  addMenu: (label?: string) => string;
  deleteMenu: (id: string) => void;
  updateMenuLabel: (id: string, label: string) => void;

  // Button CRUD
  addButton: (nodeId: string) => void;
  deleteButton: (nodeId: string, buttonId: string) => void;
  updateButton: (nodeId: string, buttonId: string, updates: Partial<MenuButton>) => void;
  moveButton: (nodeId: string, buttonId: string, row: number, col: number) => void;

  // Selection
  setSelectedNode: (id: string | null) => void;
  setSelectedButton: (nodeId: string | null, buttonId: string | null) => void;

  // Edge management
  addEdge: (source: string, sourceButtonId: string, target: string) => void;
  removeEdge: (edgeId: string) => void;
  removeEdgeByButton: (sourceButtonId: string) => void;

  // History
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  // Export
  exportJSON: () => string;
  importTree: (tree: MenuTree) => void;
}

let nextId = 1;
function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${nextId++}`;
}

function pushHistory(state: { tree: MenuTree; history: HistoryEntry[]; historyIndex: number }) {
  const newHistory = state.history.slice(0, state.historyIndex + 1);
  newHistory.push({ tree: JSON.parse(JSON.stringify(state.tree)) });
  return { history: newHistory, historyIndex: newHistory.length - 1 };
}

export const useMenuStore = create<MenuState>((set, get) => ({
  tree: { nodes: [], edges: [] },
  selectedNodeId: null,
  selectedButtonId: null,
  history: [{ tree: { nodes: [], edges: [] } }],
  historyIndex: 0,

  addMenu: (label?: string) => {
    const id = generateId('menu');
    const newNode: MenuNode = {
      id,
      label: label || `Menu ${get().tree.nodes.length + 1}`,
      buttons: [],
    };
    set((state) => {
      const newTree = {
        ...state.tree,
        nodes: [...state.tree.nodes, newNode],
      };
      const hist = pushHistory({ ...state, tree: newTree });
      return { tree: newTree, ...hist };
    });
    return id;
  },

  deleteMenu: (id: string) => {
    set((state) => {
      const newTree = {
        nodes: state.tree.nodes.filter((n) => n.id !== id),
        edges: state.tree.edges.filter((e) => e.source !== id && e.target !== id),
      };
      const hist = pushHistory({ ...state, tree: newTree });
      return {
        tree: newTree,
        ...hist,
        selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
        selectedButtonId: state.selectedNodeId === id ? null : state.selectedButtonId,
      };
    });
  },

  updateMenuLabel: (id: string, label: string) => {
    set((state) => {
      const newTree = {
        ...state.tree,
        nodes: state.tree.nodes.map((n) => (n.id === id ? { ...n, label } : n)),
      };
      const hist = pushHistory({ ...state, tree: newTree });
      return { tree: newTree, ...hist };
    });
  },

  addButton: (nodeId: string) => {
    set((state) => {
      const node = state.tree.nodes.find((n) => n.id === nodeId);
      if (!node) return state;

      const maxRow = node.buttons.reduce((max, b) => Math.max(max, b.position.row), -1);
      const newButton: MenuButton = {
        id: generateId('btn'),
        text: 'New Button',
        type: 'callback',
        value: '',
        position: { row: maxRow + 1, col: 0 },
      };

      const newTree = {
        ...state.tree,
        nodes: state.tree.nodes.map((n) =>
          n.id === nodeId ? { ...n, buttons: [...n.buttons, newButton] } : n
        ),
      };
      const hist = pushHistory({ ...state, tree: newTree });
      return { tree: newTree, ...hist };
    });
  },

  deleteButton: (nodeId: string, buttonId: string) => {
    set((state) => {
      const newTree = {
        nodes: state.tree.nodes.map((n) =>
          n.id === nodeId ? { ...n, buttons: n.buttons.filter((b) => b.id !== buttonId) } : n
        ),
        edges: state.tree.edges.filter((e) => e.sourceButtonId !== buttonId),
      };
      const hist = pushHistory({ ...state, tree: newTree });
      return {
        tree: newTree,
        ...hist,
        selectedButtonId: state.selectedButtonId === buttonId ? null : state.selectedButtonId,
      };
    });
  },

  updateButton: (nodeId: string, buttonId: string, updates: Partial<MenuButton>) => {
    set((state) => {
      const newTree = {
        ...state.tree,
        nodes: state.tree.nodes.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                buttons: n.buttons.map((b) => (b.id === buttonId ? { ...b, ...updates } : b)),
              }
            : n
        ),
      };
      const hist = pushHistory({ ...state, tree: newTree });
      return { tree: newTree, ...hist };
    });
  },

  moveButton: (nodeId: string, buttonId: string, row: number, col: number) => {
    set((state) => {
      const newTree = {
        ...state.tree,
        nodes: state.tree.nodes.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                buttons: n.buttons.map((b) =>
                  b.id === buttonId ? { ...b, position: { row, col } } : b
                ),
              }
            : n
        ),
      };
      const hist = pushHistory({ ...state, tree: newTree });
      return { tree: newTree, ...hist };
    });
  },

  setSelectedNode: (id: string | null) => {
    set({ selectedNodeId: id, selectedButtonId: null });
  },

  setSelectedButton: (nodeId: string | null, buttonId: string | null) => {
    set({ selectedNodeId: nodeId, selectedButtonId: buttonId });
  },

  addEdge: (source: string, sourceButtonId: string, target: string) => {
    set((state) => {
      const existingEdge = state.tree.edges.find((e) => e.sourceButtonId === sourceButtonId);
      let edges = state.tree.edges;
      if (existingEdge) {
        edges = edges.filter((e) => e.id !== existingEdge.id);
      }
      const newEdge: MenuEdge = {
        id: generateId('edge'),
        source,
        sourceButtonId,
        target,
      };
      const newTree = { ...state.tree, edges: [...edges, newEdge] };
      const hist = pushHistory({ ...state, tree: newTree });
      return { tree: newTree, ...hist };
    });
  },

  removeEdge: (edgeId: string) => {
    set((state) => {
      const newTree = {
        ...state.tree,
        edges: state.tree.edges.filter((e) => e.id !== edgeId),
      };
      const hist = pushHistory({ ...state, tree: newTree });
      return { tree: newTree, ...hist };
    });
  },

  removeEdgeByButton: (sourceButtonId: string) => {
    set((state) => {
      const newTree = {
        ...state.tree,
        edges: state.tree.edges.filter((e) => e.sourceButtonId !== sourceButtonId),
      };
      const hist = pushHistory({ ...state, tree: newTree });
      return { tree: newTree, ...hist };
    });
  },

  undo: () => {
    set((state) => {
      if (state.historyIndex <= 0) return state;
      const newIndex = state.historyIndex - 1;
      return {
        tree: JSON.parse(JSON.stringify(state.history[newIndex].tree)),
        historyIndex: newIndex,
      };
    });
  },

  redo: () => {
    set((state) => {
      if (state.historyIndex >= state.history.length - 1) return state;
      const newIndex = state.historyIndex + 1;
      return {
        tree: JSON.parse(JSON.stringify(state.history[newIndex].tree)),
        historyIndex: newIndex,
      };
    });
  },

  canUndo: () => {
    const state = get();
    return state.historyIndex > 0;
  },

  canRedo: () => {
    const state = get();
    return state.historyIndex < state.history.length - 1;
  },

  exportJSON: () => {
    return JSON.stringify(get().tree, null, 2);
  },

  importTree: (tree: MenuTree) => {
    set((state) => {
      const hist = pushHistory({ ...state, tree });
      return { tree, ...hist };
    });
  },
}));
