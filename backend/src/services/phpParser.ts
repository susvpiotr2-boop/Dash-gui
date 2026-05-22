import { MenuButton, MenuNode, MenuEdge, MenuTree } from '../types/menu.js';

let nextId = 1;
function generateId(prefix: string): string {
  return `${prefix}_import_${Date.now()}_${nextId++}`;
}

export function resetIdCounter(): void {
  nextId = 1;
}

interface RawButton {
  text: string;
  type: 'callback' | 'url' | 'submenu';
  value: string;
}

interface RawMenu {
  label: string;
  rows: RawButton[][];
}

/**
 * Parse PHP source code to extract Telegram bot menu structures.
 */
export function parsePhpMenus(source: string): MenuTree {
  const menus: RawMenu[] = [];

  // Strategy 1: Parse 'inline_keyboard' => [...] patterns
  parseInlineKeyboardArrays(source, menus);

  // Strategy 2: Parse Keyboard::make()->row() builder patterns
  parseBuilderPatterns(source, menus);

  // Strategy 3: Parse new InlineKeyboardMarkup([...]) patterns
  parseMarkupConstructor(source, menus);

  // Deduplicate menus by content
  const uniqueMenus = deduplicateMenus(menus);

  return convertToMenuTree(uniqueMenus);
}

/** Maximum number of characters to scan when searching for a matching bracket. */
const MAX_BRACKET_SCAN = 100_000;

/** Maximum nesting depth allowed when walking brackets. */
const MAX_BRACKET_DEPTH = 200;

/**
 * Find the matching closing bracket for an opening bracket at the given position.
 * Returns -1 if no match is found within iteration/depth limits.
 */
function findMatchingBracket(source: string, openPos: number): number {
  const openChar = source[openPos];
  const closeChar = openChar === '[' ? ']' : '}';
  let depth = 1;
  let i = openPos + 1;
  while (i < source.length && depth > 0) {
    // Guard against excessive iteration
    if (i - openPos > MAX_BRACKET_SCAN) return -1;
    if (depth > MAX_BRACKET_DEPTH) return -1;

    if (source[i] === openChar) depth++;
    else if (source[i] === closeChar) depth--;
    // Skip strings
    if (source[i] === "'" || source[i] === '"') {
      const quote = source[i];
      i++;
      while (i < source.length && source[i] !== quote) {
        if (source[i] === '\\') i++;
        i++;
      }
    }
    i++;
  }
  return depth === 0 ? i - 1 : -1;
}

function parseInlineKeyboardArrays(source: string, menus: RawMenu[]): void {
  // Find 'inline_keyboard' => [ ... ]
  const pattern = /['"]inline_keyboard['"]\s*=>\s*\[/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(source)) !== null) {
    const openBracketPos = source.lastIndexOf('[', match.index + match[0].length);
    const closeBracketPos = findMatchingBracket(source, openBracketPos);
    if (closeBracketPos === -1) continue;

    const arrayContent = source.substring(openBracketPos + 1, closeBracketPos);
    const rows = parseButtonRows(arrayContent);

    if (rows.length > 0) {
      const label = findMenuLabel(source, match.index) || `Menu ${menus.length + 1}`;
      menus.push({ label, rows });
    }
  }
}

function parseBuilderPatterns(source: string, menus: RawMenu[]): void {
  // Find Keyboard::make() occurrences and then trace ->row() chains
  const pattern = /Keyboard::make\(\)/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(source)) !== null) {
    // From the Keyboard::make() position, find all ->row(...) chains
    const startPos = match.index + match[0].length;
    const rows = extractRowChains(source, startPos);

    if (rows.length > 0) {
      const label = findMenuLabel(source, match.index) || `Menu ${menus.length + 1}`;
      menus.push({ label, rows });
    }
  }
}

function parseMarkupConstructor(source: string, menus: RawMenu[]): void {
  // Match new InlineKeyboardMarkup([...])
  const pattern = /new\s+InlineKeyboardMarkup\s*\(\s*\[/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(source)) !== null) {
    const openBracketPos = match.index + match[0].length - 1;
    const closeBracketPos = findMatchingBracket(source, openBracketPos);
    if (closeBracketPos === -1) continue;

    const arrayContent = source.substring(openBracketPos + 1, closeBracketPos);
    const rows = parseButtonRows(arrayContent);

    if (rows.length > 0) {
      const label = findMenuLabel(source, match.index) || `Menu ${menus.length + 1}`;
      menus.push({ label, rows });
    }
  }
}

/**
 * Extract ->row() chains from a position in the source code.
 * Handles nested parentheses inside row() calls.
 */
function extractRowChains(source: string, startPos: number): RawButton[][] {
  const rows: RawButton[][] = [];
  let pos = startPos;

  while (pos < source.length) {
    // Guard against excessive scan distance
    if (pos - startPos > MAX_BRACKET_SCAN) break;

    // Skip whitespace
    while (pos < source.length && /\s/.test(source[pos])) pos++;

    // Check for ->row(
    if (source.substring(pos, pos + 2) !== '->') break;
    pos += 2;

    // Skip whitespace
    while (pos < source.length && /\s/.test(source[pos])) pos++;

    const methodMatch = source.substring(pos).match(/^row\s*\(/);
    if (!methodMatch) break;

    pos += methodMatch[0].length;

    // Find matching closing paren
    let depth = 1;
    let endPos = pos;
    while (endPos < source.length && depth > 0) {
      // Guard against excessive iteration
      if (endPos - pos > MAX_BRACKET_SCAN) return rows;
      if (depth > MAX_BRACKET_DEPTH) return rows;

      if (source[endPos] === '(') depth++;
      else if (source[endPos] === ')') depth--;
      else if (source[endPos] === "'" || source[endPos] === '"') {
        const quote = source[endPos];
        endPos++;
        while (endPos < source.length && source[endPos] !== quote) {
          if (source[endPos] === '\\') endPos++;
          endPos++;
        }
      }
      if (depth > 0) endPos++;
    }

    if (depth !== 0) break;

    const rowContent = source.substring(pos, endPos);
    const buttons = parseButtonsFromBuilderRow(rowContent);
    if (buttons.length > 0) {
      rows.push(buttons);
    }

    pos = endPos + 1;
  }

  return rows;
}

/**
 * Parse rows of buttons from an array content string.
 * The content is expected to be the inner content of the inline_keyboard outer array,
 * containing sub-arrays (rows) of button definitions.
 */
function parseButtonRows(content: string): RawButton[][] {
  const rows: RawButton[][] = [];

  // Find each row array at the top level
  let i = 0;
  while (i < content.length) {
    if (content[i] === '[') {
      const closePos = findMatchingBracket(content, i);
      if (closePos === -1) break;

      const rowContent = content.substring(i + 1, closePos);
      const buttons = parseButtonsFromRowContent(rowContent);
      if (buttons.length > 0) {
        rows.push(buttons);
      }
      i = closePos + 1;
    } else {
      i++;
    }
  }

  return rows;
}

/**
 * Parse individual buttons from a row's content.
 */
function parseButtonsFromRowContent(content: string): RawButton[] {
  const buttons: RawButton[] = [];

  // Find button arrays: ['text' => '...', 'callback_data'/'url' => '...']
  const buttonPattern = /\[\s*['"]text['"]\s*=>\s*['"]([^'"]*)['"]\s*,\s*['"](\w+)['"]\s*=>\s*['"]([^'"]*)['"]/g;
  let match: RegExpExecArray | null;

  while ((match = buttonPattern.exec(content)) !== null) {
    const text = match[1];
    const actionKey = match[2];
    const actionValue = match[3];

    buttons.push({
      text,
      type: actionKey === 'url' ? 'url' : 'callback',
      value: actionValue,
    });
  }

  // Also match InlineKeyboardButton::make('text', 'data') in array context
  if (buttons.length === 0) {
    const makePattern = /InlineKeyboardButton::make\s*\(\s*['"]([^'"]*)['"]\s*(?:,\s*['"]([^'"]*)['"]\s*)?\)/g;
    while ((match = makePattern.exec(content)) !== null) {
      buttons.push({
        text: match[1],
        type: 'callback',
        value: match[2] || '',
      });
    }
  }

  return buttons;
}

function parseButtonsFromBuilderRow(content: string): RawButton[] {
  const buttons: RawButton[] = [];

  // Match InlineKeyboardButton::make('text', 'data') or KeyboardButton::make('text')
  const makePattern = /(?:InlineKeyboardButton|KeyboardButton|Button)::make\s*\(\s*['"]([^'"]*)['"]\s*(?:,\s*['"]([^'"]*)['"]\s*)?\)/g;
  let match: RegExpExecArray | null;

  while ((match = makePattern.exec(content)) !== null) {
    buttons.push({
      text: match[1],
      type: 'callback',
      value: match[2] || '',
    });
  }

  return buttons;
}

function findMenuLabel(source: string, position: number): string | null {
  const before = source.substring(Math.max(0, position - 500), position);

  // Check for function name
  const funcMatch = before.match(/function\s+(\w+)\s*\([^)]*\)\s*\{[^}]*$/s);
  if (funcMatch) return funcMatch[1];

  // Check for a comment label
  const lines = before.split('\n');
  for (let i = lines.length - 1; i >= Math.max(0, lines.length - 5); i--) {
    const commentMatch = lines[i].match(/(?:\/\/|#)\s*(.+?)\s*$/);
    if (commentMatch) return commentMatch[1].trim();
  }

  return null;
}

function deduplicateMenus(menus: RawMenu[]): RawMenu[] {
  const seen = new Map<string, RawMenu>();
  for (const menu of menus) {
    const key = JSON.stringify(menu.rows);
    if (!seen.has(key)) {
      seen.set(key, menu);
    }
  }
  return Array.from(seen.values());
}

function convertToMenuTree(rawMenus: RawMenu[]): MenuTree {
  const nodes: MenuNode[] = [];
  const edges: MenuEdge[] = [];

  for (const rawMenu of rawMenus) {
    const nodeId = generateId('menu');
    const buttons: MenuButton[] = [];

    for (let rowIdx = 0; rowIdx < rawMenu.rows.length; rowIdx++) {
      const row = rawMenu.rows[rowIdx];
      for (let colIdx = 0; colIdx < row.length; colIdx++) {
        const rawBtn = row[colIdx];
        buttons.push({
          id: generateId('btn'),
          text: rawBtn.text,
          type: rawBtn.type,
          value: rawBtn.value,
          position: { row: rowIdx, col: colIdx },
        });
      }
    }

    nodes.push({
      id: nodeId,
      label: rawMenu.label,
      buttons,
    });
  }

  // Infer edges: match button callback values to menu labels/function names
  inferEdges(nodes, edges);

  return { nodes, edges };
}

/**
 * Attempt to infer edges between menus by matching button callback values
 * to other menus' labels. Uses normalized string comparison to handle
 * common naming patterns (e.g., callback "main_menu" matching label "showMainMenu").
 */
/** Minimum length for normalized strings to be considered for edge matching. */
const MIN_NORMALIZED_LENGTH = 3;

function inferEdges(nodes: MenuNode[], edges: MenuEdge[]): void {
  // Build lookup from normalized label to node id
  const labelToNodeId = new Map<string, string>();
  for (const node of nodes) {
    const normalized = normalizeLabel(node.label);
    if (normalized && normalized.length >= MIN_NORMALIZED_LENGTH) {
      labelToNodeId.set(normalized, node.id);
    }
  }

  for (const node of nodes) {
    for (const button of node.buttons) {
      if (button.type !== 'callback' || !button.value) continue;

      const normalizedValue = normalizeLabel(button.value);
      if (!normalizedValue || normalizedValue.length < MIN_NORMALIZED_LENGTH) continue;

      const targetId = labelToNodeId.get(normalizedValue);
      if (targetId && targetId !== node.id) {
        // Convert button to submenu type
        button.type = 'submenu';
        button.value = targetId;
        edges.push({
          id: generateId('edge'),
          source: node.id,
          sourceButtonId: button.id,
          target: targetId,
        });
      }
    }
  }
}

/**
 * Normalize a label or callback value for fuzzy matching.
 * Strips common prefixes (show, display, render), removes common suffixes (menu, keyboard),
 * removes underscores/hyphens/spaces, and lowercases.
 * This allows "main_menu" to match "showMainMenu".
 */
function normalizeLabel(value: string): string {
  let s = value.toLowerCase();
  // Strip common function prefixes
  s = s.replace(/^(show|display|render|open|go_?to|goto)[-_]?/i, '');
  // Remove separators and collapse
  s = s.replace(/[-_ ]/g, '');
  // Strip common suffixes
  s = s.replace(/(menu|keyboard|markup|panel)$/i, '');
  return s;
}
