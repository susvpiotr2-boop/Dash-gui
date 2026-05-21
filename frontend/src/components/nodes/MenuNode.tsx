import { memo, useCallback } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { MenuButton } from '../../types/menu';
import { useMenuStore } from '../../store/menuStore';

interface MenuNodeData {
  label: string;
  buttons: MenuButton[];
  nodeId: string;
}

function MenuNodeComponent({ data, selected }: NodeProps<MenuNodeData>) {
  const setSelectedButton = useMenuStore((s) => s.setSelectedButton);
  const setSelectedNode = useMenuStore((s) => s.setSelectedNode);
  const selectedButtonId = useMenuStore((s) => s.selectedButtonId);

  const handleButtonClick = useCallback(
    (e: React.MouseEvent, buttonId: string) => {
      e.stopPropagation();
      setSelectedButton(data.nodeId, buttonId);
    },
    [data.nodeId, setSelectedButton]
  );

  const handleNodeClick = useCallback(() => {
    setSelectedNode(data.nodeId);
  }, [data.nodeId, setSelectedNode]);

  // Group buttons by row
  const rows: Record<number, MenuButton[]> = {};
  data.buttons.forEach((btn) => {
    const row = btn.position.row;
    if (!rows[row]) rows[row] = [];
    rows[row].push(btn);
  });

  // Sort rows by row number, and buttons within rows by col
  const sortedRowKeys = Object.keys(rows)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <div
      onClick={handleNodeClick}
      className={`bg-gray-800 rounded-lg border-2 min-w-[200px] shadow-lg ${
        selected ? 'border-blue-500' : 'border-gray-600'
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-blue-500 !w-3 !h-3" />

      <div className="px-3 py-2 border-b border-gray-600">
        <span className="text-sm font-semibold text-gray-200">{data.label}</span>
      </div>

      <div className="p-2 space-y-1">
        {sortedRowKeys.length === 0 && (
          <p className="text-xs text-gray-500 text-center py-2">No buttons</p>
        )}
        {sortedRowKeys.map((rowKey) => {
          const rowButtons = rows[rowKey].sort((a, b) => a.position.col - b.position.col);
          return (
            <div key={rowKey} className="flex gap-1">
              {rowButtons.map((btn) => (
                <button
                  key={btn.id}
                  onClick={(e) => handleButtonClick(e, btn.id)}
                  className={`flex-1 px-2 py-1.5 rounded text-xs font-medium transition-colors ${
                    selectedButtonId === btn.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-700 text-blue-300 hover:bg-gray-600'
                  }`}
                >
                  {btn.text}
                  {btn.type === 'url' && <span className="ml-1 opacity-50">↗</span>}
                  {btn.type === 'submenu' && <span className="ml-1 opacity-50">→</span>}
                </button>
              ))}
            </div>
          );
        })}
      </div>

      <Handle type="source" position={Position.Bottom} className="!bg-blue-500 !w-3 !h-3" />
    </div>
  );
}

export default memo(MenuNodeComponent);
