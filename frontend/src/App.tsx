import { ReactFlowProvider } from 'reactflow';
import MenuEditor from './components/MenuEditor';
import ButtonEditor from './components/panels/ButtonEditor';
import MenuTreePanel from './components/panels/MenuTreePanel';
import Toolbar from './components/panels/Toolbar';

function App() {
  return (
    <ReactFlowProvider>
      <div className="h-screen flex flex-col bg-gray-900">
        <Toolbar />
        <div className="flex flex-1 overflow-hidden">
          <MenuTreePanel />
          <MenuEditor />
          <ButtonEditor />
        </div>
      </div>
    </ReactFlowProvider>
  );
}

export default App;
