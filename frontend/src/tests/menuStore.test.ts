import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { useMenuStore } from '../store/menuStore';

describe('menuStore', () => {
  beforeEach(() => {
    useMenuStore.setState({
      tree: { nodes: [], edges: [] },
      selectedNodeId: null,
      selectedButtonId: null,
      history: [{ tree: { nodes: [], edges: [] } }],
      historyIndex: 0,
      nodePositions: {},
    });
  });

  describe('addMenu', () => {
    it('adds a new menu node to the tree', () => {
      const id = useMenuStore.getState().addMenu('Main Menu');
      const state = useMenuStore.getState();
      expect(state.tree.nodes).toHaveLength(1);
      expect(state.tree.nodes[0].id).toBe(id);
      expect(state.tree.nodes[0].label).toBe('Main Menu');
      expect(state.tree.nodes[0].buttons).toEqual([]);
    });

    it('auto-generates label when none provided', () => {
      useMenuStore.getState().addMenu();
      const state = useMenuStore.getState();
      expect(state.tree.nodes[0].label).toBe('Menu 1');
    });

    it('adds multiple menus', () => {
      useMenuStore.getState().addMenu('Menu A');
      useMenuStore.getState().addMenu('Menu B');
      const state = useMenuStore.getState();
      expect(state.tree.nodes).toHaveLength(2);
    });
  });

  describe('deleteMenu', () => {
    it('removes a menu from the tree', () => {
      const id = useMenuStore.getState().addMenu('To Delete');
      useMenuStore.getState().deleteMenu(id);
      const state = useMenuStore.getState();
      expect(state.tree.nodes).toHaveLength(0);
    });

    it('removes associated edges when deleting a menu', () => {
      const sourceId = useMenuStore.getState().addMenu('Source');
      const targetId = useMenuStore.getState().addMenu('Target');
      useMenuStore.getState().addButton(sourceId);
      const btn = useMenuStore.getState().tree.nodes.find((n) => n.id === sourceId)!.buttons[0];
      useMenuStore.getState().addEdge(sourceId, btn.id, targetId);
      expect(useMenuStore.getState().tree.edges).toHaveLength(1);

      useMenuStore.getState().deleteMenu(targetId);
      expect(useMenuStore.getState().tree.edges).toHaveLength(0);
    });

    it('clears selection if deleted node was selected', () => {
      const id = useMenuStore.getState().addMenu('Selected');
      useMenuStore.getState().setSelectedNode(id);
      useMenuStore.getState().deleteMenu(id);
      expect(useMenuStore.getState().selectedNodeId).toBeNull();
    });
  });

  describe('addButton', () => {
    it('adds a button to the specified menu', () => {
      const menuId = useMenuStore.getState().addMenu('Test');
      useMenuStore.getState().addButton(menuId);
      const node = useMenuStore.getState().tree.nodes.find((n) => n.id === menuId);
      expect(node!.buttons).toHaveLength(1);
      expect(node!.buttons[0].text).toBe('New Button');
      expect(node!.buttons[0].type).toBe('callback');
    });

    it('adds buttons in consecutive rows', () => {
      const menuId = useMenuStore.getState().addMenu('Test');
      useMenuStore.getState().addButton(menuId);
      useMenuStore.getState().addButton(menuId);
      const node = useMenuStore.getState().tree.nodes.find((n) => n.id === menuId);
      expect(node!.buttons[0].position.row).toBe(0);
      expect(node!.buttons[1].position.row).toBe(1);
    });
  });

  describe('updateButton', () => {
    it('updates button text', () => {
      const menuId = useMenuStore.getState().addMenu('Test');
      useMenuStore.getState().addButton(menuId);
      const btnId = useMenuStore.getState().tree.nodes.find((n) => n.id === menuId)!.buttons[0].id;
      useMenuStore.getState().updateButton(menuId, btnId, { text: 'Updated' });
      const btn = useMenuStore.getState().tree.nodes.find((n) => n.id === menuId)!.buttons[0];
      expect(btn.text).toBe('Updated');
    });

    it('changes button action type', () => {
      const menuId = useMenuStore.getState().addMenu('Test');
      useMenuStore.getState().addButton(menuId);
      const btnId = useMenuStore.getState().tree.nodes.find((n) => n.id === menuId)!.buttons[0].id;
      useMenuStore.getState().updateButton(menuId, btnId, { type: 'url', value: 'https://example.com' });
      const btn = useMenuStore.getState().tree.nodes.find((n) => n.id === menuId)!.buttons[0];
      expect(btn.type).toBe('url');
      expect(btn.value).toBe('https://example.com');
    });
  });

  describe('deleteButton', () => {
    it('removes a button from a menu', () => {
      const menuId = useMenuStore.getState().addMenu('Test');
      useMenuStore.getState().addButton(menuId);
      const btnId = useMenuStore.getState().tree.nodes.find((n) => n.id === menuId)!.buttons[0].id;
      useMenuStore.getState().deleteButton(menuId, btnId);
      const node = useMenuStore.getState().tree.nodes.find((n) => n.id === menuId);
      expect(node!.buttons).toHaveLength(0);
    });

    it('removes edges associated with deleted button', () => {
      const sourceId = useMenuStore.getState().addMenu('Source');
      const targetId = useMenuStore.getState().addMenu('Target');
      useMenuStore.getState().addButton(sourceId);
      const btnId = useMenuStore.getState().tree.nodes.find((n) => n.id === sourceId)!.buttons[0].id;
      useMenuStore.getState().addEdge(sourceId, btnId, targetId);
      expect(useMenuStore.getState().tree.edges).toHaveLength(1);

      useMenuStore.getState().deleteButton(sourceId, btnId);
      expect(useMenuStore.getState().tree.edges).toHaveLength(0);
    });
  });

  describe('undo/redo', () => {
    it('undo reverts the last action', () => {
      useMenuStore.getState().addMenu('Menu 1');
      expect(useMenuStore.getState().tree.nodes).toHaveLength(1);

      useMenuStore.getState().undo();
      expect(useMenuStore.getState().tree.nodes).toHaveLength(0);
    });

    it('redo restores undone action', () => {
      useMenuStore.getState().addMenu('Menu 1');
      useMenuStore.getState().undo();
      expect(useMenuStore.getState().tree.nodes).toHaveLength(0);

      useMenuStore.getState().redo();
      expect(useMenuStore.getState().tree.nodes).toHaveLength(1);
    });

    it('canUndo returns false when at initial state', () => {
      expect(useMenuStore.getState().canUndo()).toBe(false);
    });

    it('canUndo returns true after an action', () => {
      useMenuStore.getState().addMenu('Menu');
      expect(useMenuStore.getState().canUndo()).toBe(true);
    });

    it('canRedo returns false when at latest state', () => {
      useMenuStore.getState().addMenu('Menu');
      expect(useMenuStore.getState().canRedo()).toBe(false);
    });

    it('canRedo returns true after undo', () => {
      useMenuStore.getState().addMenu('Menu');
      useMenuStore.getState().undo();
      expect(useMenuStore.getState().canRedo()).toBe(true);
    });

    it('undo multiple steps', () => {
      useMenuStore.getState().addMenu('Menu 1');
      useMenuStore.getState().addMenu('Menu 2');
      useMenuStore.getState().addMenu('Menu 3');
      expect(useMenuStore.getState().tree.nodes).toHaveLength(3);

      useMenuStore.getState().undo();
      expect(useMenuStore.getState().tree.nodes).toHaveLength(2);

      useMenuStore.getState().undo();
      expect(useMenuStore.getState().tree.nodes).toHaveLength(1);
    });
  });

  describe('edges', () => {
    it('addEdge creates a connection between menus', () => {
      const sourceId = useMenuStore.getState().addMenu('Source');
      const targetId = useMenuStore.getState().addMenu('Target');
      useMenuStore.getState().addButton(sourceId);
      const btnId = useMenuStore.getState().tree.nodes.find((n) => n.id === sourceId)!.buttons[0].id;
      useMenuStore.getState().addEdge(sourceId, btnId, targetId);

      const edge = useMenuStore.getState().tree.edges[0];
      expect(edge.source).toBe(sourceId);
      expect(edge.target).toBe(targetId);
      expect(edge.sourceButtonId).toBe(btnId);
    });

    it('addEdge replaces existing edge for same button', () => {
      const sourceId = useMenuStore.getState().addMenu('Source');
      const target1Id = useMenuStore.getState().addMenu('Target1');
      const target2Id = useMenuStore.getState().addMenu('Target2');
      useMenuStore.getState().addButton(sourceId);
      const btnId = useMenuStore.getState().tree.nodes.find((n) => n.id === sourceId)!.buttons[0].id;

      useMenuStore.getState().addEdge(sourceId, btnId, target1Id);
      useMenuStore.getState().addEdge(sourceId, btnId, target2Id);

      expect(useMenuStore.getState().tree.edges).toHaveLength(1);
      expect(useMenuStore.getState().tree.edges[0].target).toBe(target2Id);
    });
  });

  describe('exportJSON', () => {
    it('produces valid JSON representation', () => {
      const id = useMenuStore.getState().addMenu('Export Test');
      useMenuStore.getState().addButton(id);

      const json = useMenuStore.getState().exportJSON();
      const parsed = JSON.parse(json);

      expect(parsed.nodes).toHaveLength(1);
      expect(parsed.nodes[0].label).toBe('Export Test');
      expect(parsed.nodes[0].buttons).toHaveLength(1);
      expect(parsed.edges).toEqual([]);
    });
  });

  describe('nodePositions', () => {
    it('initializes position when adding a menu', () => {
      const id = useMenuStore.getState().addMenu('Positioned');
      const positions = useMenuStore.getState().nodePositions;
      expect(positions[id]).toEqual({ x: 0, y: 0 });
    });

    it('persists positions via updateNodePosition', () => {
      const id = useMenuStore.getState().addMenu('Drag Test');
      useMenuStore.getState().updateNodePosition(id, 150, 250);
      const positions = useMenuStore.getState().nodePositions;
      expect(positions[id]).toEqual({ x: 150, y: 250 });
    });

    it('preserves positions across store updates', () => {
      const id = useMenuStore.getState().addMenu('Keep Position');
      useMenuStore.getState().updateNodePosition(id, 500, 600);
      // Adding another menu should not reset existing positions
      useMenuStore.getState().addMenu('Another');
      const positions = useMenuStore.getState().nodePositions;
      expect(positions[id]).toEqual({ x: 500, y: 600 });
    });
  });

  describe('debounced undo', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('undo after debounced text edits restores pre-edit state', () => {
      const menuId = useMenuStore.getState().addMenu('Test Menu');
      useMenuStore.getState().addButton(menuId);
      const btnId = useMenuStore.getState().tree.nodes.find((n) => n.id === menuId)!.buttons[0].id;

      // The state before text edits: button text is "New Button"
      expect(useMenuStore.getState().tree.nodes[0].buttons[0].text).toBe('New Button');

      // Simulate a burst of text edits (typing)
      useMenuStore.getState().updateButton(menuId, btnId, { text: 'N' });
      useMenuStore.getState().updateButton(menuId, btnId, { text: 'Ne' });
      useMenuStore.getState().updateButton(menuId, btnId, { text: 'New' });
      useMenuStore.getState().updateButton(menuId, btnId, { text: 'New ' });
      useMenuStore.getState().updateButton(menuId, btnId, { text: 'New N' });
      useMenuStore.getState().updateButton(menuId, btnId, { text: 'New Name' });

      // Current state after edits
      expect(useMenuStore.getState().tree.nodes[0].buttons[0].text).toBe('New Name');

      // Fire the debounce timer
      vi.advanceTimersByTime(300);

      // Undo should restore to the state BEFORE the typing burst started
      useMenuStore.getState().undo();
      const undoneText = useMenuStore.getState().tree.nodes[0].buttons[0].text;
      expect(undoneText).toBe('New Button');
    });
  });
});
