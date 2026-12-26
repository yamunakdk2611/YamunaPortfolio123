import { Duplex } from 'node:stream';
import { Connection, type PoolOptions } from 'mysql2';

/**
 * Cloudflare Workers support for mysql2. Nothing in this file runs on Node.js (Vercel, local dev).
 *
 * Workers cannot upgrade a node:net socket to TLS the way mysql2 does, so connections use the
 * platform's own TCP socket API and its startTls(). Workers always verifies the server certificate.
 */

type CloudflareSocket = {
  readable: ReadableStream<Uint8Array>;
  writable: WritableStream<Uint8Array>;
  close(): Promise<void>;
  startTls(): CloudflareSocket;
};
type CloudflareSockets = {
  connect(
    address: { hostname: string; port: number },
    options: { secureTransport: 'starttls' },
  ): CloudflareSocket;
};
type RequestContext = { ctx?: object };

export const isCloudflareWorkers = () =>
  typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';

/** OpenNext exposes the current request's context here; `ctx` is a new object for every request. */
export const workersRequestKey = (): object | undefined =>
  (globalThis as unknown as Record<symbol, RequestContext | undefined>)[
    Symbol.for('__cloudflare-context__')
  ]?.ctx;

class WorkersSocket extends Duplex {
  private socket: CloudflareSocket;
  private reader: ReadableStreamDefaultReader<Uint8Array>;
  private writer: WritableStreamDefaultWriter<Uint8Array>;
  private lastWrite: Promise<void> = Promise.resolve();
  private resumeReading?: () => void;

  constructor(hostname: string, port: number) {
    super({ allowHalfOpen: false });
    // Resolved at runtime so bundlers never see the Workers-only "cloudflare:" module.
    const { connect } = process.getBuiltinModule(
      'cloudflare:sockets',
    ) as unknown as CloudflareSockets;
    this.socket = connect({ hostname, port }, { secureTransport: 'starttls' });
    this.reader = this.socket.readable.getReader();
    this.writer = this.socket.writable.getWriter();
    this.readGreeting().catch((error) => this.destroy(error));
  }

  /** Reads only the server greeting: startTls() needs the socket to have no read in progress. */
  private async readGreeting() {
    let greeting = Buffer.alloc(0);
    while (greeting.length < 4 || greeting.length < 4 + greeting.readUIntLE(0, 3)) {
      const { value, done } = await this.reader.read();
      if (done) {
        this.push(null);
        return;
      }
      greeting = Buffer.concat([greeting, value]);
    }
    this.push(greeting);
  }

  async startTls() {
    await this.lastWrite;
    this.reader.releaseLock();
    this.writer.releaseLock();
    this.socket = this.socket.startTls();
    this.reader = this.socket.readable.getReader();
    this.writer = this.socket.writable.getWriter();
    this.readAll().catch((error) => this.destroy(error));
  }

  private async readAll() {
    for (;;) {
      const { value, done } = await this.reader.read();
      if (done) break;
      if (!this.push(value)) {
        await new Promise<void>((resume) => {
          this.resumeReading = resume;
        });
      }
    }
    this.push(null);
  }

  _read() {
    this.resumeReading?.();
    this.resumeReading = undefined;
  }

  _write(chunk: Buffer, _encoding: BufferEncoding, callback: (error?: Error | null) => void) {
    this.lastWrite = this.writer.write(chunk);
    this.lastWrite.then(() => callback(), callback);
  }

  _final(callback: (error?: Error | null) => void) {
    this.writer.close().then(() => callback(), callback);
  }

  _destroy(error: Error | null, callback: (error?: Error | null) => void) {
    this.resumeReading?.();
    this.socket.close().catch(() => undefined);
    callback(error);
  }
}

type MysqlConnection = {
  stream: Duplex;
  packetParser: { execute(data: Buffer): void };
  startTLS(onSecure: (error?: Error) => void): void;
};

/** Replaces mysql2's Node.js-only TLS upgrade. mysql2 calls this right after its SSL request. */
function installWorkersTls() {
  (Connection.prototype as unknown as MysqlConnection).startTLS = function (onSecure) {
    (this.stream as WorkersSocket).startTls().then(() => onSecure(), onSecure);
  };
}

/** mysql2 pool options that differ on Workers. */
export function workersPoolOptions(host: string, port: number): PoolOptions {
  installWorkersTls();
  return {
    // Workers forbids generating code from strings, which mysql2 does by default.
    disableEval: true,
    stream: () => new WorkersSocket(host, port),
    // A request may hold at most six open connections in total, including cache and fetch calls.
    connectionLimit: 3,
  };
}
