import assert from 'node:assert/strict'
import {test} from 'node:test'
import {EventStreamParser} from './eventStreamParser.js'

function collect(chunks) {
  const parser = new EventStreamParser()
  const events = []
  const retries = []
  parser.on('event', event => events.push(event))
  parser.on('retry', retry => retries.push(retry))
  for (const chunk of chunks) parser.chunk(chunk)
  return {events, retries}
}

test('accepts mixed line endings across every possible two-chunk boundary', () => {
  const stream = '\uFEFFid: 4\rdata: first\r\ndata: second\n\r\nevent: custom\rdata\r\r'
  const expected = [
    {type: 'message', data: 'first\nsecond', lastEventId: '4'},
    {type: 'custom', data: '', lastEventId: '4'},
  ]
  for (let split = 0; split <= stream.length; split++) {
    assert.deepEqual(collect([stream.slice(0, split), '', stream.slice(split)]).events, expected)
  }
})

test('ignores invalid IDs and retry values and retains valid retry strings', () => {
  const stream = 'id: old\nid: a\0b\nretry: -5\nretry: 20ms\nretry: 0010\ndata: ok\n\n'
  assert.deepEqual(collect([...stream]), {
    events: [{type: 'message', data: 'ok', lastEventId: 'old'}],
    retries: ['0010'],
  })
})

test('waits for a blank line and ignores comments and unknown fields', () => {
  assert.deepEqual(collect([': pin\nthing: ignore\ndata: pending\n']).events, [])
})
