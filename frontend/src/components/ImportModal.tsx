import { useState, useCallback, useRef } from 'react';
import { useMenuStore } from '../store/menuStore';
import { MenuTree } from '../types/menu';

interface ImportModalProps {
  onClose: () => void;
}

type ImportState = 'idle' | 'uploading' | 'preview' | 'error';

interface ParseResult {
  success: boolean;
  data?: MenuTree;
  message?: string;
  error?: string;
}

export default function ImportModal({ onClose }: ImportModalProps) {
  const [state, setState] = useState<ImportState>('idle');
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ParseResult | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importTree = useMenuStore((s) => s.importTree);

  const handleFile = useCallback(async (selectedFile: File) => {
    if (!selectedFile.name.endsWith('.php')) {
      setErrorMessage('Please select a .php file');
      setState('error');
      return;
    }

    if (selectedFile.size > 1024 * 1024) {
      setErrorMessage('File too large. Maximum size is 1MB.');
      setState('error');
      return;
    }

    setFile(selectedFile);
    setState('uploading');
    setErrorMessage('');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/import/php`, {
        method: 'POST',
        body: formData,
      });

      const data: ParseResult = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || 'Upload failed');
        setState('error');
        return;
      }

      setResult(data);

      if (data.data && data.data.nodes.length === 0) {
        setErrorMessage('No menu structures found in the uploaded file');
        setState('error');
      } else {
        setState('preview');
      }
    } catch (err) {
      setErrorMessage('Failed to connect to server. Make sure the backend is running.');
      setState('error');
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) {
        handleFile(droppedFile);
      }
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = e.target.files?.[0];
      if (selectedFile) {
        handleFile(selectedFile);
      }
    },
    [handleFile]
  );

  const handleImport = useCallback(() => {
    if (result?.data) {
      importTree(result.data);
      onClose();
    }
  }, [result, importTree, onClose]);

  const handleReset = useCallback(() => {
    setState('idle');
    setFile(null);
    setResult(null);
    setErrorMessage('');
  }, []);

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg shadow-xl w-full max-w-lg mx-4 border border-gray-700">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
          <h2 className="text-lg font-semibold text-gray-200">Import PHP Menu</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 text-xl leading-none"
          >
            &times;
          </button>
        </div>

        <div className="p-4">
          {state === 'idle' && (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                dragOver
                  ? 'border-blue-500 bg-blue-500/10'
                  : 'border-gray-600 hover:border-gray-500'
              }`}
            >
              <div className="text-gray-400 mb-2">
                <svg
                  className="w-12 h-12 mx-auto mb-3 text-gray-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <p className="text-sm">
                  Drag and drop a .php file here, or click to browse
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Maximum file size: 1MB
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".php"
                onChange={handleFileInput}
                className="hidden"
              />
            </div>
          )}

          {state === 'uploading' && (
            <div className="text-center py-8">
              <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-3"></div>
              <p className="text-sm text-gray-400">
                Parsing {file?.name}...
              </p>
            </div>
          )}

          {state === 'error' && (
            <div className="py-4">
              <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 mb-4">
                <p className="text-sm text-red-300">{errorMessage}</p>
              </div>
              <button
                onClick={handleReset}
                className="w-full bg-gray-700 hover:bg-gray-600 text-gray-200 text-sm font-medium px-4 py-2 rounded transition-colors"
              >
                Try Another File
              </button>
            </div>
          )}

          {state === 'preview' && result?.data && (
            <div className="py-2">
              <div className="bg-gray-900 rounded-lg p-3 mb-4 max-h-64 overflow-y-auto">
                <p className="text-xs text-gray-400 mb-2">{result.message}</p>
                {result.data.nodes.map((node) => (
                  <div
                    key={node.id}
                    className="mb-3 last:mb-0 border border-gray-700 rounded p-2"
                  >
                    <p className="text-sm font-medium text-gray-200 mb-1">
                      {node.label}
                    </p>
                    <div className="space-y-1">
                      {Array.from(
                        new Set(node.buttons.map((b) => b.position.row))
                      )
                        .sort((a, b) => a - b)
                        .map((row) => (
                          <div key={row} className="flex gap-1">
                            {node.buttons
                              .filter((b) => b.position.row === row)
                              .sort((a, b) => a.position.col - b.position.col)
                              .map((btn) => (
                                <span
                                  key={btn.id}
                                  className="bg-blue-600/30 border border-blue-700 text-blue-200 text-xs px-2 py-0.5 rounded"
                                >
                                  {btn.text}
                                </span>
                              ))}
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleReset}
                  className="flex-1 bg-gray-700 hover:bg-gray-600 text-gray-200 text-sm font-medium px-4 py-2 rounded transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImport}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded transition-colors"
                >
                  Import {result.data.nodes.length} Menu(s)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
