'use strict';
/* Minimal WebSocket (RFC 6455) server side, text frames only, zero dependencies.
 * Enough for the presence relay: handshake, masked client frames, fragmentation,
 * ping/pong, close, and a payload size limit. Not a general-purpose library. */
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

class WSConn extends EventEmitter {
  constructor(socket, { maxPayload = 64 * 1024 } = {}) {
    super();
    this.socket = socket;
    this.maxPayload = maxPayload;
    this.buf = Buffer.alloc(0);
    this.frag = null;
    this.open = true;
    this.alive = true;
    this.pending = new Map();
    this.blocked = false;
    socket.on('drain', () => {
      this.blocked = false;
      for (const [peer, frame] of this.pending) {
        this.pending.delete(peer);
        this.writeFrame(frame);
        if (this.blocked) break;
      }
    });
    socket.setNoDelay(true);
    socket.on('data', d => this._data(d));
    socket.on('close', () => this._closed());
    socket.on('error', () => this._closed());
  }

  _data(chunk) {
    this.buf = this.buf.length ? Buffer.concat([this.buf, chunk]) : chunk;
    for (;;) {
      if (this.buf.length < 2) return;
      const b0 = this.buf[0], b1 = this.buf[1];
      const fin = (b0 & 0x80) !== 0, op = b0 & 0x0f, masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f, off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) {
        if (this.buf.length < 10) return;
        const big = this.buf.readBigUInt64BE(2);
        if (big > BigInt(this.maxPayload)) return this.close(1009, 'too big');
        len = Number(big); off = 10;
      }
      if (!masked) return this.close(1002, 'client frames must be masked');
      if (len > this.maxPayload) return this.close(1009, 'too big');
      if (this.buf.length < off + 4 + len) return;
      const mask = this.buf.subarray(off, off + 4);
      const payload = Buffer.from(this.buf.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
      this.buf = this.buf.subarray(off + 4 + len);
      this._frame(fin, op, payload);
      if (!this.open) return;
    }
  }

  _frame(fin, op, payload) {
    if (op === 0x8) return this.close(1000);                    // close
    if (op === 0x9) return this._send(0xA, payload);            // ping -> pong
    if (op === 0xA) { this.alive = true; return; }               // pong
    if (op === 0x0) {                                           // continuation
      if (!this.frag) return this.close(1002, 'unexpected continuation');
      this.frag.parts.push(payload);
      this.frag.size += payload.length;
      if (this.frag.size > this.maxPayload) return this.close(1009, 'too big');
      if (fin) { const { op: o, parts } = this.frag; this.frag = null; this._deliver(o, Buffer.concat(parts)); }
      return;
    }
    if (op === 0x1 || op === 0x2) {
      if (!fin) { this.frag = { op, parts: [payload], size: payload.length }; return; }
      return this._deliver(op, payload);
    }
    this.close(1002, 'bad opcode');
  }

  _deliver(op, payload) {
    if (op !== 0x1) return; // binary frames are ignored
    this.emit('message', payload.toString('utf8'));
  }

  static frame(op, payload) {
    const len = Buffer.byteLength(payload);
    const offset = len < 126 ? 2 : len < 65536 ? 4 : 10;
    const frame = Buffer.allocUnsafe(offset + len);
    frame[0] = 0x80 | op;
    frame[1] = offset === 2 ? len : offset === 4 ? 126 : 127;
    if (offset === 4) frame.writeUInt16BE(len, 2);
    if (offset === 10) frame.writeBigUInt64BE(BigInt(len), 2);
    if (typeof payload === 'string') frame.write(payload, offset);
    else payload.copy(frame, offset);
    return frame;
  }

  writeFrame(frame) {
    if (!this.open) return;
    try { if (!this.socket.write(frame)) this.blocked = true; }
    catch { this._closed(); }
  }

  // A slow recipient only needs each peer's newest complete snapshot.
  relay(peer, frame, leaving) {
    if (leaving) this.pending.delete(peer);
    else if (this.blocked) { this.pending.set(peer, frame); return; }
    this.writeFrame(frame);
  }

  _send(op, payload) { this.writeFrame(WSConn.frame(op, payload)); }

  send(text) { this._send(0x1, Buffer.from(String(text), 'utf8')); }
  ping() { this.alive = false; this._send(0x9, Buffer.alloc(0)); }

  close(code = 1000, reason = '') {
    if (!this.open) return;
    const r = Buffer.from(String(reason).slice(0, 100), 'utf8');
    const p = Buffer.alloc(2 + r.length);
    p.writeUInt16BE(code, 0);
    r.copy(p, 2);
    this._send(0x8, p);
    this.open = false;
    try { this.socket.end(); } catch {}
    setTimeout(() => { try { this.socket.destroy(); } catch {} }, 1000).unref();
    this.emit('close');
  }

  _closed() {
    if (!this.open) return;
    this.open = false;
    try { this.socket.destroy(); } catch {}
    this.emit('close');
  }
}

/** Completes the handshake for an HTTP `upgrade` event. Returns a WSConn or null. */
function upgrade(req, socket, opts) {
  const key = req.headers['sec-websocket-key'];
  const isWs = String(req.headers.upgrade || '').toLowerCase() === 'websocket';
  if (!isWs || !key || req.headers['sec-websocket-version'] !== '13') {
    socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
    return null;
  }
  const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`);
  return new WSConn(socket, opts);
}

module.exports = { upgrade, WSConn };
