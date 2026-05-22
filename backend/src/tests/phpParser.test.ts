import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parsePhpMenus, resetIdCounter } from '../services/phpParser.js';

function readFixture(name: string): string {
  return readFileSync(join(__dirname, 'fixtures', name), 'utf-8');
}

describe('phpParser', () => {
  beforeEach(() => {
    resetIdCounter();
  });

  describe('InlineKeyboardMarkup array definitions', () => {
    it('should parse a file with inline_keyboard array definition', () => {
      const source = readFixture('sample-inline-keyboard.php');
      const result = parsePhpMenus(source);

      expect(result.nodes.length).toBeGreaterThanOrEqual(1);
      const menu = result.nodes[0];
      expect(menu.buttons.length).toBe(6);

      // First row: Settings, Help
      const row0 = menu.buttons.filter((b) => b.position.row === 0);
      expect(row0.length).toBe(2);
      expect(row0[0].text).toBe('Settings');
      expect(row0[0].type).toBe('callback');
      expect(row0[0].value).toBe('settings');
      expect(row0[1].text).toBe('Help');

      // Second row: Visit Website (url type)
      const row1 = menu.buttons.filter((b) => b.position.row === 1);
      expect(row1.length).toBe(1);
      expect(row1[0].text).toBe('Visit Website');
      expect(row1[0].type).toBe('url');
      expect(row1[0].value).toBe('https://example.com');

      // Third row: About, Contact, FAQ
      const row2 = menu.buttons.filter((b) => b.position.row === 2);
      expect(row2.length).toBe(3);
      expect(row2[0].text).toBe('About');
      expect(row2[1].text).toBe('Contact');
      expect(row2[2].text).toBe('FAQ');
    });

    it('should correctly identify button row groupings', () => {
      const source = readFixture('sample-inline-keyboard.php');
      const result = parsePhpMenus(source);

      const menu = result.nodes[0];
      const maxRow = Math.max(...menu.buttons.map((b) => b.position.row));
      expect(maxRow).toBe(2); // 3 rows (0, 1, 2)

      // Check column assignments
      const row0 = menu.buttons.filter((b) => b.position.row === 0);
      expect(row0[0].position.col).toBe(0);
      expect(row0[1].position.col).toBe(1);
    });
  });

  describe('Keyboard builder patterns', () => {
    it('should parse a file using Keyboard::make()->row() pattern', () => {
      const source = readFixture('sample-builder-pattern.php');
      const result = parsePhpMenus(source);

      expect(result.nodes.length).toBeGreaterThanOrEqual(1);
      const menu = result.nodes[0];
      expect(menu.buttons.length).toBe(4);

      // First row: Profile, Notifications
      const row0 = menu.buttons.filter((b) => b.position.row === 0);
      expect(row0.length).toBe(2);
      expect(row0[0].text).toBe('Profile');
      expect(row0[0].value).toBe('profile');
      expect(row0[1].text).toBe('Notifications');
      expect(row0[1].value).toBe('notifications');

      // Second row: Language
      const row1 = menu.buttons.filter((b) => b.position.row === 1);
      expect(row1.length).toBe(1);
      expect(row1[0].text).toBe('Language');

      // Third row: Back to Main
      const row2 = menu.buttons.filter((b) => b.position.row === 2);
      expect(row2.length).toBe(1);
      expect(row2[0].text).toBe('Back to Main');
    });
  });

  describe('Nested submenus', () => {
    it('should parse a file with multiple sendMessage calls with different keyboards', () => {
      const source = readFixture('sample-nested-menus.php');
      const result = parsePhpMenus(source);

      expect(result.nodes.length).toBeGreaterThanOrEqual(3);

      // Check that different menus have their own buttons
      const totalButtons = result.nodes.reduce((sum, n) => sum + n.buttons.length, 0);
      expect(totalButtons).toBeGreaterThanOrEqual(10);
    });

    it('should handle multiple menu definitions in a single file', () => {
      const source = readFixture('sample-nested-menus.php');
      const result = parsePhpMenus(source);

      // Each function defines a separate menu
      expect(result.nodes.length).toBeGreaterThanOrEqual(3);

      // Each node should have a unique id
      const ids = result.nodes.map((n) => n.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });

  describe('Edge cases', () => {
    it('should handle file with no menu definitions', () => {
      const source = readFixture('sample-no-menus.php');
      const result = parsePhpMenus(source);

      expect(result.nodes).toHaveLength(0);
      expect(result.edges).toHaveLength(0);
    });

    it('should handle malformed PHP gracefully (no crash)', () => {
      const malformedSources = [
        '<?php $x = [[[[[;',
        '',
        'not even php',
        '<?php function() { $keyboard = [',
        '<?php InlineKeyboardButton::make(',
        'random garbage !@#$%^&*()',
      ];

      for (const source of malformedSources) {
        expect(() => parsePhpMenus(source)).not.toThrow();
      }
    });

    it('should handle deeply nested brackets without hanging (DoS protection)', () => {
      // Create a file with 10000 unclosed brackets - should bail out, not hang
      const malicious = '<?php $x = ' + '['.repeat(10000) + ';';
      const start = Date.now();
      const result = parsePhpMenus(malicious);
      const elapsed = Date.now() - start;
      // Should complete quickly (under 1 second)
      expect(elapsed).toBeLessThan(1000);
      expect(result.nodes).toHaveLength(0);
    });

    it('should not infer edges when normalized label is shorter than 3 characters', () => {
      // "showX" normalizes to "x" (1 char) and "go_to_x_menu" also normalizes to "x"
      // This should NOT create an edge due to the minimum-length guard
      const source = `<?php
// showX
function showX($chatId, $bot) {
    $keyboard = [
        'inline_keyboard' => [
            [
                ['text' => 'Action', 'callback_data' => 'do_something']
            ]
        ]
    ];
    $bot->sendMessage(['chat_id' => $chatId, 'reply_markup' => json_encode($keyboard)]);
}

// otherMenu
function otherMenu($chatId, $bot) {
    $keyboard = [
        'inline_keyboard' => [
            [
                ['text' => 'Go X', 'callback_data' => 'go_to_x_menu']
            ]
        ]
    ];
    $bot->sendMessage(['chat_id' => $chatId, 'reply_markup' => json_encode($keyboard)]);
}`;
      const result = parsePhpMenus(source);

      // Both menus should be parsed
      expect(result.nodes.length).toBe(2);

      // No edges should be inferred since "x" is too short (< 3 chars)
      expect(result.edges.length).toBe(0);
    });

    it('should infer edges between menus when callback data matches function names', () => {
      const source = readFixture('sample-nested-menus.php');
      const result = parsePhpMenus(source);

      // The nested menus fixture has "products" callback -> showProductsMenu,
      // "cart" callback -> showCartMenu, and "main_menu" callback -> showMainMenu
      expect(result.edges.length).toBeGreaterThan(0);

      // Verify edge structure
      for (const edge of result.edges) {
        expect(edge).toHaveProperty('id');
        expect(edge).toHaveProperty('source');
        expect(edge).toHaveProperty('sourceButtonId');
        expect(edge).toHaveProperty('target');
        // Source and target should be different
        expect(edge.source).not.toBe(edge.target);
      }
    });

    it('should return a valid MenuTree structure', () => {
      const source = readFixture('sample-inline-keyboard.php');
      const result = parsePhpMenus(source);

      // Verify structure
      expect(result).toHaveProperty('nodes');
      expect(result).toHaveProperty('edges');
      expect(Array.isArray(result.nodes)).toBe(true);
      expect(Array.isArray(result.edges)).toBe(true);

      // Verify node structure
      for (const node of result.nodes) {
        expect(node).toHaveProperty('id');
        expect(node).toHaveProperty('label');
        expect(node).toHaveProperty('buttons');
        expect(typeof node.id).toBe('string');
        expect(typeof node.label).toBe('string');
        expect(Array.isArray(node.buttons)).toBe(true);

        for (const btn of node.buttons) {
          expect(btn).toHaveProperty('id');
          expect(btn).toHaveProperty('text');
          expect(btn).toHaveProperty('type');
          expect(btn).toHaveProperty('value');
          expect(btn).toHaveProperty('position');
          expect(['callback', 'url', 'submenu']).toContain(btn.type);
          expect(typeof btn.position.row).toBe('number');
          expect(typeof btn.position.col).toBe('number');
        }
      }
    });
  });
});
