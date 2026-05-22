import { ReactFlowProvider } from 'reactflow';
import MenuEditor from './components/MenuEditor';
import ButtonEditor from './components/panels/ButtonEditor';
import MenuTreePanel from './components/panels/MenuTreePanel';
import Toolbar from './components/panels/Toolbar';
import { ReactFlowContextProvider } from './context/ReactFlowContext';

function App() {
  return (
    <ReactFlowProvider>
      <ReactFlowContextProvider>
        <div className="h-screen flex flex-col bg-gray-900">
          <Toolbar />
          <div className="flex flex-1 overflow-hidden">
            <MenuTreePanel />
            <MenuEditor />
            <ButtonEditor />
          </div>
        </div>
      </ReactFlowContextProvider>
    </ReactFlowProvider>
  );
}

export default App;
