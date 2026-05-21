import '@testing-library/jest-dom';

// Mock ResizeObserver for ReactFlow in jsdom
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
