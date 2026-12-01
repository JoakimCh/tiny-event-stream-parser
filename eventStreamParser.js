
import {EventEmitter} from 'node:events'

// https://html.spec.whatwg.org/multipage/server-sent-events.html#parsing-an-event-stream

export class EventStreamParser extends EventEmitter {
  #leftover = ''
  #skipLF = false
  #firstChunk = true
  #event = {data: ''}
  #lastEventId = ''

  chunk(chunk) {
    if (!chunk.length) return
    if (this.#firstChunk) {
      this.#firstChunk = false
      if (chunk[0] === '\uFEFF') chunk = chunk.slice(1)
    }
    let offset = this.#skipLF && chunk[0] === '\n' ? 1 : 0
    this.#skipLF = false
    const lineEnding = /[\r\n]/g
    lineEnding.lastIndex = offset
    for (let match; (match = lineEnding.exec(chunk));) {
      const line = this.#leftover + chunk.slice(offset, match.index)
      this.#leftover = ''
      offset = lineEnding.lastIndex
      if (match[0] === '\r') {
        if (chunk[offset] === '\n') offset++
        this.#skipLF = offset === chunk.length && chunk[offset - 1] === '\r'
        lineEnding.lastIndex = offset
      }
      if (!line) { // empty lines separate events
        if (this.#event.data) {
          let data = this.#event.data
          if (data.endsWith('\n')) {
            data = data.slice(0, -1)
          }
          const eventData = {
            type: this.#event.name || 'message',
            data: data || '',
            lastEventId: this.#lastEventId || '',
          }
          this.emit('event', eventData)
        }
        this.#event = {data: ''}
      } else { // a non-empty line
        const colPos = line.indexOf(':')
        let fieldName, fieldValue
        if (colPos == -1) { // if no colon then the entire line is a field name
          fieldName = line
          fieldValue = ''
        } else  {
          fieldName = line.slice(0, colPos)
          if (fieldName) {
            fieldValue = line.slice(colPos + (line[colPos+1] == ' ' ? 2 : 1))
          }
        }
        switch (fieldName) {
          case 'id':
            if (!fieldValue.includes('\0')) this.#lastEventId = fieldValue
            break
          case 'event': this.#event.name = fieldValue; break
          case 'data': this.#event.data += fieldValue+'\n'; break
          case 'retry':
            if (/^[0-9]+$/.test(fieldValue)) this.emit('retry', fieldValue)
            break
        }
      }
    }
    this.#leftover += chunk.slice(offset)
  }
}
