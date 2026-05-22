import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { join } from 'path';
import { readFileSync } from 'fs';
import app from '../index.js';

describe('POST /api/import/php', () => {
  it('should accept a PHP file upload and return parsed menu structure', async () => {
    const fixturePath = join(__dirname, 'fixtures', 'sample-inline-keyboard.php');
    const response = await request(app)
      .post('/api/import/php')
      .attach('file', fixturePath);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty('nodes');
    expect(response.body.data).toHaveProperty('edges');
    expect(response.body.data.nodes.length).toBeGreaterThanOrEqual(1);

    // Verify the parsed buttons
    const menu = response.body.data.nodes[0];
    expect(menu.buttons.length).toBeGreaterThan(0);
    expect(menu.buttons[0]).toHaveProperty('text');
    expect(menu.buttons[0]).toHaveProperty('type');
    expect(menu.buttons[0]).toHaveProperty('value');
    expect(menu.buttons[0]).toHaveProperty('position');
  });

  it('should return empty result for PHP file with no menus', async () => {
    const fixturePath = join(__dirname, 'fixtures', 'sample-no-menus.php');
    const response = await request(app)
      .post('/api/import/php')
      .attach('file', fixturePath);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.nodes).toHaveLength(0);
    expect(response.body.message).toContain('No menu structures found');
  });

  it('should reject non-.php files', async () => {
    const response = await request(app)
      .post('/api/import/php')
      .attach('file', Buffer.from('hello'), {
        filename: 'test.txt',
        contentType: 'text/plain',
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('.php');
  });

  it('should reject files larger than 1MB', async () => {
    const largeContent = 'x'.repeat(1.5 * 1024 * 1024);
    const response = await request(app)
      .post('/api/import/php')
      .attach('file', Buffer.from(largeContent), {
        filename: 'large.php',
        contentType: 'application/x-php',
      });

    expect(response.status).toBe(413);
    expect(response.body.error).toContain('too large');
  });

  it('should return 400 when no file is uploaded', async () => {
    const response = await request(app)
      .post('/api/import/php');

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('No file');
  });

  it('should parse nested menus from fixture', async () => {
    const fixturePath = join(__dirname, 'fixtures', 'sample-nested-menus.php');
    const response = await request(app)
      .post('/api/import/php')
      .attach('file', fixturePath);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.nodes.length).toBeGreaterThanOrEqual(3);
  });
});
