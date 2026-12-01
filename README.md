# Tiny Event Stream Parser

A small Node.js ES module for parsing text chunks from Server-Sent Events (SSE). Useful for streaming APIs where an HTTP response contains event fields instead of a single JSON document.

```js
import {EventStreamParser} from './eventStreamParser.js'

const parser = new EventStreamParser()
parser.on('event', event => console.log(event.type, event.data))
parser.on('retry', value => console.log('Retry:', value))
parser.chunk('data: hello\n\n')
```

Feed decoded text chunks, not arbitrary binary chunks. When reading a byte stream use a streaming TextDecoder. Event objects contain type, data and lastEventId. The parser does not open HTTP connections, reconnect or parse JSON payloads.

## Status

Experimental 0.x. The parser accepts CR, LF and CRLF, including a CRLF split across chunks. It strips an initial BOM, ignores IDs containing NUL, and emits valid decimal retry values as strings. Run the regression tests with `node --test eventStreamParser.test.js`.

The original release shared the project as-is while documentation and tests were still in progress.

See the [HTML event-stream specification](https://html.spec.whatwg.org/multipage/server-sent-events.html#parsing-an-event-stream). MIT license.
