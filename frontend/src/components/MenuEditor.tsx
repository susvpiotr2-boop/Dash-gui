import { useCallback, useEffect, useMemo, useRef } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Node,
  Edge,
  useNodesState,
  useEdgesState,
  NodeChange,
  ReactFlowInstance,
} from 'reactflow';
import 'reactflow/dist/style.css';
import MenuNodeComponent from './nodes/MenuNode';
import { useMenuStore } from '../store/menuStore';
import { useReactFlowContext } from '../context/ReactFlowContext';

const nodeTypes = { menuNode: MenuNodeComponent };

export default function MenuEditor() {
  const tree = useMenuStore((s) => s.tree);
  const nodePositions = useMenuStore((s) => s.nodePositions);
  const updateNodePosition = useMenuStore((s) => s.updateNodePosition);
  const setSelectedNode = useMenuStore((s) => s.setSelectedNode);
  const deleteMenu = useMenuStore((s) => s.deleteMenu);
  const undo = useMenuStore((s) => s.undo);
  const redo = useMenuStore((s) => s.redo);
  const reactFlowInstance = useRef<ReactFlowInstance | null>(null);
  const { setInstance } = useReactFlowContext();

  const flowNodes: Node[] = useMemo(
    () =>
      tree.nodes.map((n, i) => ({
        id: n.id,
        type: 'menuNode',
        position: nodePositions[n.id] || { x: (i % 3) * 300, y: Math.floor(i / 3) * 300 },
        data: { label: n.label, buttons: n.buttons, nodeId: n.id },
      })),
    [tree.nodes, nodePositions]
  );

  const flowEdges: Edge[] = useMemo(
    () =>
      tree.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        animated: true,
        style: { stroke: '#3b82f6' },
      })),
    [tree.edges]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(flowNodes);
  const [edges, setEdges] = useEdgesState(flowEdges);

  useEffect(() => {
    setNodes(flowNodes);
  }, [flowNodes, setNodes]);

  useEffect(() => {
    setEdges(flowEdges);
  }, [flowEdges, setEdges]);

  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(changes);
      // Persist position changes to the store
      for (const change of changes) {
        if (change.type === 'position' && change.position && change.dragging === false) {
          updateNodePosition(change.id, change.position.x, change.position.y);
        }
      }
    },
    [onNodesChange, updateNodePosition]
  );

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      setSelectedNode(node.id);
    },
    [setSelectedNode]
  );

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, [setSelectedNode]);

  const onInit = useCallback((instance: ReactFlowInstance) => {
    reactFlowInstance.current = instance;
    setInstance(instance);
  }, [setInstance]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Delete') {
        const state = useMenuStore.getState();
        if (state.selectedNodeId && !state.selectedButtonId) {
          deleteMenu(state.selectedNodeId);
        } else if (state.selectedNodeId && state.selectedButtonId) {
          useMenuStore.getState().deleteButton(state.selectedNodeId, state.selectedButtonId);
        }
      }
      if (e.ctrlKey && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if (e.ctrlKey && e.shiftKey && (e.key === 'Z' || e.key === 'z')) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [deleteMenu, undo, redo]);

  return (
    <div className="flex-1 h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        onInit={onInit}
        nodeTypes={nodeTypes}
        fitView
        className="bg-gray-900"
      >
        <Background color="#374151" gap={20} />
        <Controls className="!bg-gray-800 !border-gray-600 !shadow-lg [&>button]:!bg-gray-700 [&>button]:!border-gray-600 [&>button]:!fill-gray-300" />
      </ReactFlow>
    </div>
  );
}
