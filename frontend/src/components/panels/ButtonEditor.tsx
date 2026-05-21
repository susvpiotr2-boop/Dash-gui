import { useMenuStore } from '../../store/menuStore';

export default function ButtonEditor() {
  const selectedNodeId = useMenuStore((s) => s.selectedNodeId);
  const selectedButtonId = useMenuStore((s) => s.selectedButtonId);
  const tree = useMenuStore((s) => s.tree);
  const updateButton = useMenuStore((s) => s.updateButton);
  const addButton = useMenuStore((s) => s.addButton);
  const deleteButton = useMenuStore((s) => s.deleteButton);
  const addEdge = useMenuStore((s) => s.addEdge);
  const removeEdgeByButton = useMenuStore((s) => s.removeEdgeByButton);
  const updateMenuLabel = useMenuStore((s) => s.updateMenuLabel);

  const selectedNode = tree.nodes.find((n) => n.id === selectedNodeId);
  const selectedButton = selectedNode?.buttons.find((b) => b.id === selectedButtonId);

  if (!selectedNodeId || !selectedNode) {
    return (
      <div className="w-64 bg-gray-800 border-l border-gray-700 p-4">
        <p className="text-gray-400 text-sm">Select a menu node or button to edit its properties</p>
      </div>
    );
  }

  return (
    <div className="w-64 bg-gray-800 border-l border-gray-700 p-4 overflow-y-auto">
      <h3 className="text-sm font-semibold text-gray-200 mb-3">Menu Properties</h3>

      <div className="mb-4">
        <label className="block text-xs text-gray-400 mb-1">Menu Label</label>
        <input
          type="text"
          value={selectedNode.label}
          onChange={(e) => updateMenuLabel(selectedNodeId, e.target.value)}
          className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
        />
      </div>

      <div className="mb-4">
        <button
          onClick={() => addButton(selectedNodeId)}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium py-1.5 rounded transition-colors"
        >
          + Add Button
        </button>
      </div>

      {selectedButton && (
        <>
          <hr className="border-gray-700 mb-3" />
          <h3 className="text-sm font-semibold text-gray-200 mb-3">Button Properties</h3>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Button Text</label>
              <input
                type="text"
                value={selectedButton.text}
                onChange={(e) =>
                  updateButton(selectedNodeId, selectedButton.id, { text: e.target.value })
                }
                className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Action Type</label>
              <select
                value={selectedButton.type}
                onChange={(e) => {
                  const newType = e.target.value as 'submenu' | 'url' | 'callback';
                  updateButton(selectedNodeId, selectedButton.id, { type: newType, value: '' });
                  if (newType !== 'submenu') {
                    removeEdgeByButton(selectedButton.id);
                  }
                }}
                className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
              >
                <option value="callback">Callback</option>
                <option value="url">URL</option>
                <option value="submenu">Submenu</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">
                {selectedButton.type === 'url'
                  ? 'URL'
                  : selectedButton.type === 'submenu'
                    ? 'Target Menu'
                    : 'Callback Data'}
              </label>
              {selectedButton.type === 'submenu' ? (
                <select
                  value={selectedButton.value}
                  onChange={(e) => {
                    const targetId = e.target.value;
                    updateButton(selectedNodeId, selectedButton.id, { value: targetId });
                    if (targetId) {
                      addEdge(selectedNodeId, selectedButton.id, targetId);
                    } else {
                      removeEdgeByButton(selectedButton.id);
                    }
                  }}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
                >
                  <option value="">-- Select Menu --</option>
                  {tree.nodes
                    .filter((n) => n.id !== selectedNodeId)
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={selectedButton.value}
                  onChange={(e) =>
                    updateButton(selectedNodeId, selectedButton.id, { value: e.target.value })
                  }
                  placeholder={selectedButton.type === 'url' ? 'https://...' : 'callback_data'}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
                />
              )}
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs text-gray-400 mb-1">Row</label>
                <input
                  type="number"
                  min={0}
                  value={selectedButton.position.row}
                  onChange={(e) =>
                    updateButton(selectedNodeId, selectedButton.id, {
                      position: { ...selectedButton.position, row: parseInt(e.target.value) || 0 },
                    })
                  }
                  className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs text-gray-400 mb-1">Column</label>
                <input
                  type="number"
                  min={0}
                  value={selectedButton.position.col}
                  onChange={(e) =>
                    updateButton(selectedNodeId, selectedButton.id, {
                      position: { ...selectedButton.position, col: parseInt(e.target.value) || 0 },
                    })
                  }
                  className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <button
              onClick={() => deleteButton(selectedNodeId, selectedButton.id)}
              className="w-full bg-red-600 hover:bg-red-700 text-white text-xs font-medium py-1.5 rounded transition-colors"
            >
              Delete Button
            </button>
          </div>
        </>
      )}
    </div>
  );
}
