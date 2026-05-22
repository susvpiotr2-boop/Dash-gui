export interface MenuButton {
  id: string;
  text: string;
  type: 'submenu' | 'url' | 'callback';
  value: string;
  position: { row: number; col: number };
}

export interface MenuNode {
  id: string;
  label: string;
  buttons: MenuButton[];
}

export interface MenuEdge {
  id: string;
  source: string;
  sourceButtonId: string;
  target: string;
}

export interface MenuTree {
  nodes: MenuNode[];
  edges: MenuEdge[];
}
