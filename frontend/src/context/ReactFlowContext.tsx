import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { ReactFlowInstance } from 'reactflow';

interface ReactFlowContextValue {
  instance: ReactFlowInstance | null;
  setInstance: (instance: ReactFlowInstance) => void;
}

const ReactFlowCtx = createContext<ReactFlowContextValue>({
  instance: null,
  setInstance: () => {},
});

export function ReactFlowContextProvider({ children }: { children: ReactNode }) {
  const [instance, setInstanceState] = useState<ReactFlowInstance | null>(null);

  const setInstance = useCallback((inst: ReactFlowInstance) => {
    setInstanceState(inst);
  }, []);

  return (
    <ReactFlowCtx.Provider value={{ instance, setInstance }}>
      {children}
    </ReactFlowCtx.Provider>
  );
}

export function useReactFlowContext(): ReactFlowContextValue {
  return useContext(ReactFlowCtx);
}
