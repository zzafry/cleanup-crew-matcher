import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHAT_SANITIZE } from '../src/lib/markdown.ts'

// The chat answer is AI text built from data anyone could plant instructions in: nothing in it may load a URL by itself.
test('chat answers keep text formatting only: no images, links, media or attributes', () => {
  for (const tag of ['img', 'image', 'svg', 'picture', 'source', 'video', 'audio', 'iframe', 'object', 'embed', 'a', 'style', 'link', 'form', 'input'])
    assert.ok(!CHAT_SANITIZE.ALLOWED_TAGS.includes(tag), `${tag} must not be allowed`)
  assert.deepEqual(CHAT_SANITIZE.ALLOWED_ATTR, [])
  for (const tag of ['p', 'strong', 'em', 'ul', 'ol', 'li', 'table', 'code']) assert.ok(CHAT_SANITIZE.ALLOWED_TAGS.includes(tag))
})
