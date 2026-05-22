import { useState } from 'react';
import { useMenuStore } from '../../store/menuStore';
import ExportModal from '../ExportModal';
import ImportModal from '../ImportModal';

export default function Toolbar() {
  const addMenu = useMenuStore((s) => s.addMenu);
  const deleteMenu = useMenuStore((s) => s.deleteMenu);
  const selectedNodeId = useMenuStore((s) => s.selectedNodeId);
  const undo = useMenuStore((s) => s.undo);
  const redo = useMenuStore((s) => s.redo);
  const canUndo = useMenuStore((s) => s.canUndo);
  const canRedo = useMenuStore((s) => s.canRedo);
  const [showExport, setShowExport] = useState(false);
  const [showImport, setShowImport] = useState(false);

  return (
    <>
      <div className="h-12 bg-gray-800 border-b border-gray-700 flex items-center px-4 gap-2">
        <span className="text-sm font-bold text-gray-200 mr-4">Telegram Menu Dashboard</span>

        <button
          onClick={() => addMenu()}
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1.5 rounded transition-colors"
        >
          Add Menu
        </button>

        <button
          onClick={() => selectedNodeId && deleteMenu(selectedNodeId)}
          disabled={!selectedNodeId}
          className="bg-red-600 hover:bg-red-700 disabled:bg-gray-700 disabled:text-gray-500 text-white text-xs font-medium px-3 py-1.5 rounded transition-colors"
        >
          Delete Selected
        </button>

        <div className="w-px h-6 bg-gray-700 mx-2" />

        <button
          onClick={() => undo()}
          disabled={!canUndo()}
          className="bg-gray-700 hover:bg-gray-600 disabled:bg-gray-700 disabled:text-gray-500 text-gray-200 text-xs font-medium px-3 py-1.5 rounded transition-colors"
        >
          Undo
        </button>

        <button
          onClick={() => redo()}
          disabled={!canRedo()}
          className="bg-gray-700 hover:bg-gray-600 disabled:bg-gray-700 disabled:text-gray-500 text-gray-200 text-xs font-medium px-3 py-1.5 rounded transition-colors"
        >
          Redo
        </button>

        <div className="w-px h-6 bg-gray-700 mx-2" />

        <button
          onClick={() => setShowExport(true)}
          className="bg-green-600 hover:bg-green-700 text-white text-xs font-medium px-3 py-1.5 rounded transition-colors"
        >
          Export JSON
        </button>

        <button
          onClick={() => setShowImport(true)}
          className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium px-3 py-1.5 rounded transition-colors"
        >
          Import PHP
        </button>
      </div>

      {showExport && <ExportModal onClose={() => setShowExport(false)} />}
      {showImport && <ImportModal onClose={() => setShowImport(false)} />}
    </>
  );
}
