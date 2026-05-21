import { useMenuStore } from '../../store/menuStore';

export default function MenuTreePanel() {
  const tree = useMenuStore((s) => s.tree);
  const selectedNodeId = useMenuStore((s) => s.selectedNodeId);
  const setSelectedNode = useMenuStore((s) => s.setSelectedNode);
  const addMenu = useMenuStore((s) => s.addMenu);

  const handleMenuClick = (nodeId: string) => {
    setSelectedNode(nodeId);
    // Navigate ReactFlow to center on this node
    const rfInstance = (window as unknown as Record<string, unknown>).__reactFlowInstance as
      | { current: { fitView: (opts: { nodes: { id: string }[]; duration: number }) => void } | null }
      | undefined;
    if (rfInstance?.current) {
      rfInstance.current.fitView({ nodes: [{ id: nodeId }], duration: 400 });
    }
  };

  // Build tree structure: root nodes are those not targeted by any edge
  const targetIds = new Set(tree.edges.map((e) => e.target));
  const rootNodes = tree.nodes.filter((n) => !targetIds.has(n.id));
  const childrenOf = (parentId: string) => {
    const childIds = tree.edges.filter((e) => e.source === parentId).map((e) => e.target);
    return tree.nodes.filter((n) => childIds.includes(n.id));
  };

  const renderNode = (nodeId: string, depth: number, visited: Set<string>): React.ReactNode => {
    if (visited.has(nodeId)) return null;
    visited.add(nodeId);
    const node = tree.nodes.find((n) => n.id === nodeId);
    if (!node) return null;
    const children = childrenOf(nodeId);

    return (
      <div key={nodeId} style={{ paddingLeft: depth * 12 }}>
        <button
          onClick={() => handleMenuClick(nodeId)}
          className={`w-full text-left px-2 py-1 rounded text-sm transition-colors ${
            selectedNodeId === nodeId
              ? 'bg-blue-600 text-white'
              : 'text-gray-300 hover:bg-gray-700'
          }`}
        >
          {node.label}
        </button>
        {children.map((child) => renderNode(child.id, depth + 1, visited))}
      </div>
    );
  };

  // Render all nodes: root nodes first with tree structure, then orphans
  const rendered = new Set<string>();
  const treeContent = rootNodes.map((n) => renderNode(n.id, 0, rendered));
  const orphans = tree.nodes.filter((n) => !rendered.has(n.id));
  const orphanContent = orphans.map((n) => renderNode(n.id, 0, rendered));

  return (
    <div className="w-56 bg-gray-800 border-r border-gray-700 flex flex-col">
      <div className="p-3 border-b border-gray-700">
        <h3 className="text-sm font-semibold text-gray-200 mb-2">Menu Tree</h3>
        <button
          onClick={() => addMenu()}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium py-1.5 rounded transition-colors"
        >
          + Add Menu
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {tree.nodes.length === 0 && (
          <p className="text-xs text-gray-500 text-center py-4">No menus yet</p>
        )}
        {treeContent}
        {orphanContent}
      </div>
    </div>
  );
}
