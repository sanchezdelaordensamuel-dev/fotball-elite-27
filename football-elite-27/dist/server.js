"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ../../../opt/npm-tools/node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/constants.js"(exports2, module2) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module2.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: /* @__PURE__ */ Symbol("kIsForOnEventAttribute"),
      kListener: /* @__PURE__ */ Symbol("kListener"),
      kStatusCode: /* @__PURE__ */ Symbol("status-code"),
      kWebSocket: /* @__PURE__ */ Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// ../../../opt/npm-tools/node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/buffer-util.js"(exports2, module2) {
    "use strict";
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (data instanceof ArrayBuffer) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module2.exports = {
      concat,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = require("bufferutil");
        module2.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module2.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// ../../../opt/npm-tools/node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/limiter.js"(exports2, module2) {
    "use strict";
    var kDone = /* @__PURE__ */ Symbol("kDone");
    var kRun = /* @__PURE__ */ Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module2.exports = Limiter;
  }
});

// ../../../opt/npm-tools/node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/permessage-deflate.js"(exports2, module2) {
    "use strict";
    var zlib = require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = /* @__PURE__ */ Symbol("permessage-deflate");
    var kTotalLength = /* @__PURE__ */ Symbol("total-length");
    var kCallback = /* @__PURE__ */ Symbol("callback");
    var kBuffers = /* @__PURE__ */ Symbol("buffers");
    var kError = /* @__PURE__ */ Symbol("error");
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/reponse
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        const params = response[0];
        if (this._options.clientNoContextTakeover === false && params.client_no_context_takeover) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/reponse
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                const num2 = +value;
                if (!Number.isInteger(num2) || num2 < 8 || num2 > 15) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = num2;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              const num2 = +value;
              if (!Number.isInteger(num2) || num2 < 8 || num2 > 15) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = num2;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          const err = this._inflate[kError];
          if (err) {
            this._inflate.close();
            this._inflate = null;
            callback(err);
            return;
          }
          const data2 = bufferUtil.concat(
            this._inflate[kBuffers],
            this._inflate[kTotalLength]
          );
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module2.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this[kError] = new RangeError("Max payload size exceeded");
      this[kError].code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      this[kError][kStatusCode] = 1009;
      this.removeListener("data", inflateOnData);
      this.reset();
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      if (this[kError]) {
        this[kCallback](this[kError]);
        return;
      }
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// ../../../opt/npm-tools/node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/validation.js"(exports2, module2) {
    "use strict";
    var { isUtf8 } = require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module2.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module2.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = require("utf-8-validate");
        module2.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// ../../../opt/npm-tools/node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/receiver.js"(exports2, module2) {
    "use strict";
    var { Writable } = require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._opcode === 8 && this._state == GET_INFO) return cb();
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        if (n === this._buffers[0].length) return this._buffers.shift();
        if (n < this._buffers[0].length) {
          const buf = this._buffers[0];
          this._buffers[0] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + n,
            buf.length - n
          );
          return new FastBuffer(buf.buffer, buf.byteOffset, n);
        }
        const dst = Buffer.allocUnsafe(n);
        do {
          const buf = this._buffers[0];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(this._buffers.shift(), offset);
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[0] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this._loop = false;
              return;
          }
        } while (this._loop);
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        const buf = this.consume(2);
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num2 = buf.readUInt32BE(0);
        if (num2 > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num2 * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module2.exports = Receiver2;
  }
});

// ../../../opt/npm-tools/node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/sender.js"(exports2, module2) {
    "use strict";
    var { Duplex } = require("stream");
    var { randomFillSync } = require("crypto");
    var {
      types: { isUint8Array }
    } = require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = /* @__PURE__ */ Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) return [target, data];
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module2.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// ../../../opt/npm-tools/node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/event-target.js"(exports2, module2) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = /* @__PURE__ */ Symbol("kCode");
    var kData = /* @__PURE__ */ Symbol("kData");
    var kError = /* @__PURE__ */ Symbol("kError");
    var kMessage = /* @__PURE__ */ Symbol("kMessage");
    var kReason = /* @__PURE__ */ Symbol("kReason");
    var kTarget = /* @__PURE__ */ Symbol("kTarget");
    var kType = /* @__PURE__ */ Symbol("kType");
    var kWasClean = /* @__PURE__ */ Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module2.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// ../../../opt/npm-tools/node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/extension.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k2) => {
              let values = params[k2];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k2 : `${k2}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module2.exports = { format, parse };
  }
});

// ../../../opt/npm-tools/node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/websocket.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var https = require("https");
    var http = require("http");
    var net = require("net");
    var tls = require("tls");
    var { randomBytes: randomBytes3, createHash } = require("crypto");
    var { Duplex, Readable } = require("stream");
    var { URL: URL2 } = require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = /* @__PURE__ */ Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            protocols = [];
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              protocols = [];
            } else {
              protocols = [protocols];
            }
          }
          initAsClient(this, address, protocols, options);
        } else {
          this._autoPong = options.autoPong;
          this._closeTimeout = options.closeTimeout;
          this._isServer = true;
        }
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._readyState = _WebSocket.CLOSING;
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module2.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      websocket._autoPong = opts.autoPong;
      websocket._closeTimeout = opts.closeTimeout;
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL2) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL2(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:") {
        parsedUrl.protocol = "ws:";
      } else if (parsedUrl.protocol === "https:") {
        parsedUrl.protocol = "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes3(16).toString("base64");
      const request = isSecure ? https.request : http.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        opts.auth = `${parsedUrl.username}:${parsedUrl.password}`;
      }
      if (isIpcUrl) {
        const parts = opts.path.split(":");
        opts.socketPath = parts[0];
        opts.path = parts[1];
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        req = websocket._req = request(opts);
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("response", (res) => {
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL2(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeMessage = reason;
      websocket._closeCode = code;
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong) websocket.pong(data, !this._isServer, NOOP);
      websocket.emit("ping", data);
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// ../../../opt/npm-tools/node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/stream.js"(exports2, module2) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module2.exports = createWebSocketStream2;
  }
});

// ../../../opt/npm-tools/node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/subprotocol.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module2.exports = { parse };
  }
});

// ../../../opt/npm-tools/node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "../../../opt/npm-tools/node_modules/ws/lib/websocket-server.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var http = require("http");
    var { Duplex } = require("stream");
    var { createHash } = require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http.createServer((req, res) => {
            const body = http.STATUS_CODES[426];
            res.writeHead(426, {
              "Content-Length": body.length,
              "Content-Type": "text/plain"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = +req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message);
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== 13 && version !== 8) {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === 8 ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module2.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// server/index.ts
var index_exports = {};
__export(index_exports, {
  startServer: () => startServer
});
module.exports = __toCommonJS(index_exports);
var import_http = require("http");
var import_fs = require("fs");
var import_path = require("path");
var import_zlib = require("zlib");
var import_os = require("os");

// ../../../opt/npm-tools/node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);

// server/RoomManager.ts
var import_crypto2 = require("crypto");

// shared/constants.ts
var TICK_RATE = 60;
var DT = 1 / TICK_RATE;
var PROTOCOL_VERSION = 3;
var PITCH = {
  length: 105,
  width: 68,
  halfL: 52.5,
  halfW: 34
};
var GOAL = {
  width: 7.32,
  halfW: 3.66,
  height: 2.44,
  depth: 2,
  postR: 0.06
};
var AREA = { depth: 16.5, halfW: 20.16 };
var PENALTY_SPOT = 11;
var CENTER_RADIUS = 9.15;
var BALL_R = 0.11;
var PLAYER_R = 0.38;
var RECONNECT_GRACE_MS = 3e4;
var IDLE_LOBBY_TTL_MS = 45 * 6e4;
var DURATIONS = [4, 6, 8, 10, 12];
var DIFFICULTIES = [
  { id: "facil", label: "F\xE1cil" },
  { id: "normal", label: "Normal" },
  { id: "dificil", label: "Dif\xEDcil" },
  { id: "leyenda", label: "Leyenda" }
];
var STADIUMS = [
  { id: "elite", name: "Estadio Elite Arena", time: "night", capacity: "82.000" },
  { id: "costa", name: "Estadio Costa Calma", time: "sunset", capacity: "41.500" },
  { id: "norte", name: "Coliseo del Norte", time: "day", capacity: "64.200" }
];
var Anim = {
  Idle: 0,
  Move: 1,
  // caminar/correr/sprint (se deriva de la velocidad)
  Kick: 2,
  // disparo
  Pass: 3,
  Tackle: 4,
  Slide: 5,
  Fall: 6,
  GetUp: 7,
  Celebrate: 8,
  Header: 9,
  Dive: 10,
  GkHold: 11,
  Throw: 12,
  // saque de banda / saque de portero con la mano
  Jockey: 13,
  Shield: 14,
  Skill: 15,
  Stumble: 16,
  Spin: 17,
  // ruleta
  StepOver: 18,
  // bicicleta
  Rainbow: 19,
  // sombrero / lambretta
  Roll: 20
  // pisada lateral
};
var BUTTONS = ["cross", "circle", "square", "triangle", "l1", "r1", "l2", "r2", "options", "up", "down", "left", "right"];
var IN_SPRINT = 1;
var IN_SHIELD = 2;
var IN_PRESS = 4;
var IN_CONTAIN = 8;
var IN_GKRUSH = 16;
var IN_L1 = 32;

// server/Room.ts
var import_crypto = require("crypto");

// shared/formations.ts
var GK = { pos: "POR", role: "GK", d: 0.03, l: 0, num: 1 };
var FORMATIONS = {
  "4-3-3": [
    GK,
    { pos: "LD", role: "DF", d: 0.25, l: 0.78, num: 2 },
    { pos: "DFC", role: "DF", d: 0.2, l: 0.27, num: 4 },
    { pos: "DFC", role: "DF", d: 0.2, l: -0.27, num: 5 },
    { pos: "LI", role: "DF", d: 0.25, l: -0.78, num: 3 },
    { pos: "MC", role: "MF", d: 0.44, l: 0.38, num: 8 },
    { pos: "MCD", role: "MF", d: 0.37, l: 0, num: 6 },
    { pos: "MC", role: "MF", d: 0.44, l: -0.38, num: 10 },
    { pos: "ED", role: "FW", d: 0.66, l: 0.72, num: 7 },
    { pos: "DC", role: "FW", d: 0.72, l: 0, num: 9 },
    { pos: "EI", role: "FW", d: 0.66, l: -0.72, num: 11 }
  ],
  "4-4-2": [
    GK,
    { pos: "LD", role: "DF", d: 0.24, l: 0.78, num: 2 },
    { pos: "DFC", role: "DF", d: 0.2, l: 0.27, num: 4 },
    { pos: "DFC", role: "DF", d: 0.2, l: -0.27, num: 5 },
    { pos: "LI", role: "DF", d: 0.24, l: -0.78, num: 3 },
    { pos: "MD", role: "MF", d: 0.46, l: 0.76, num: 7 },
    { pos: "MC", role: "MF", d: 0.41, l: 0.22, num: 8 },
    { pos: "MC", role: "MF", d: 0.41, l: -0.22, num: 6 },
    { pos: "MI", role: "MF", d: 0.46, l: -0.76, num: 11 },
    { pos: "DC", role: "FW", d: 0.7, l: 0.18, num: 9 },
    { pos: "DC", role: "FW", d: 0.7, l: -0.18, num: 10 }
  ],
  "4-2-3-1": [
    GK,
    { pos: "LD", role: "DF", d: 0.25, l: 0.78, num: 2 },
    { pos: "DFC", role: "DF", d: 0.2, l: 0.27, num: 4 },
    { pos: "DFC", role: "DF", d: 0.2, l: -0.27, num: 5 },
    { pos: "LI", role: "DF", d: 0.25, l: -0.78, num: 3 },
    { pos: "MCD", role: "MF", d: 0.37, l: 0.2, num: 6 },
    { pos: "MCD", role: "MF", d: 0.37, l: -0.2, num: 8 },
    { pos: "MD", role: "MF", d: 0.58, l: 0.68, num: 7 },
    { pos: "MP", role: "MF", d: 0.58, l: 0, num: 10 },
    { pos: "MI", role: "MF", d: 0.58, l: -0.68, num: 11 },
    { pos: "DC", role: "FW", d: 0.73, l: 0, num: 9 }
  ],
  "3-5-2": [
    GK,
    { pos: "DFC", role: "DF", d: 0.21, l: 0.42, num: 4 },
    { pos: "DFC", role: "DF", d: 0.19, l: 0, num: 5 },
    { pos: "DFC", role: "DF", d: 0.21, l: -0.42, num: 3 },
    { pos: "CAD", role: "MF", d: 0.44, l: 0.86, num: 2 },
    { pos: "MC", role: "MF", d: 0.44, l: 0.3, num: 8 },
    { pos: "MCD", role: "MF", d: 0.35, l: 0, num: 6 },
    { pos: "MC", role: "MF", d: 0.44, l: -0.3, num: 10 },
    { pos: "CAI", role: "MF", d: 0.44, l: -0.86, num: 11 },
    { pos: "DC", role: "FW", d: 0.7, l: 0.18, num: 9 },
    { pos: "DC", role: "FW", d: 0.7, l: -0.18, num: 7 }
  ],
  "3-4-3": [
    GK,
    { pos: "DFC", role: "DF", d: 0.21, l: 0.42, num: 4 },
    { pos: "DFC", role: "DF", d: 0.19, l: 0, num: 5 },
    { pos: "DFC", role: "DF", d: 0.21, l: -0.42, num: 3 },
    { pos: "MD", role: "MF", d: 0.43, l: 0.82, num: 2 },
    { pos: "MC", role: "MF", d: 0.4, l: 0.22, num: 8 },
    { pos: "MC", role: "MF", d: 0.4, l: -0.22, num: 6 },
    { pos: "MI", role: "MF", d: 0.43, l: -0.82, num: 11 },
    { pos: "ED", role: "FW", d: 0.66, l: 0.6, num: 7 },
    { pos: "DC", role: "FW", d: 0.72, l: 0, num: 9 },
    { pos: "EI", role: "FW", d: 0.66, l: -0.6, num: 10 }
  ]
};
var FORMATION_NAMES = Object.keys(FORMATIONS);

// shared/rng.ts
function hashString(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var Rng = class {
  next;
  constructor(seed) {
    this.next = mulberry32(seed);
  }
  float() {
    return this.next();
  }
  range(a, b) {
    return a + (b - a) * this.next();
  }
  int(a, b) {
    return Math.floor(this.range(a, b + 1));
  }
  pick(arr) {
    return arr[Math.floor(this.next() * arr.length) % arr.length];
  }
  chance(p) {
    return this.next() < p;
  }
  gauss() {
    const u = Math.max(1e-9, this.next());
    const v = this.next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
};

// shared/teams.ts
var k = (shirt, shirt2, pattern, shorts, socks, number = "#ffffff") => ({
  shirt,
  shirt2,
  pattern,
  shorts,
  socks,
  number
});
var gkk = (c, n = "#111111") => k(c, c, "solid", c, c, n);
var crest = (shape, c1, c2, c3, initials, stars = 0) => ({
  shape,
  c1,
  c2,
  c3,
  initials,
  stars
});
var TEAMS = [
  // ---------------- CLUBES ----------------
  {
    id: "rma",
    name: "REAL MADRID",
    short: "RMA",
    national: false,
    locale: "es",
    ovr: 87,
    att: 89,
    mid: 86,
    def: 84,
    gk: 88,
    formation: "4-3-3",
    home: k("#f7f7f4", "#d9b75c", "solid", "#f7f7f4", "#f7f7f4", "#1b2a4a"),
    away: k("#1b2a4a", "#d9b75c", "solid", "#1b2a4a", "#1b2a4a", "#d9b75c"),
    gkKit: gkk("#5d2e8c", "#ffffff"),
    crest: crest("round", "#f7f7f4", "#d9b75c", "#3a2b7a", "RM", 0)
  },
  {
    id: "fcb",
    name: "FC BARCELONA",
    short: "BAR",
    national: false,
    locale: "es",
    ovr: 86,
    att: 88,
    mid: 87,
    def: 82,
    gk: 85,
    formation: "4-3-3",
    home: k("#a50044", "#004d98", "stripes", "#004d98", "#a50044", "#f2c94c"),
    away: k("#f0c84c", "#a50044", "solid", "#f0c84c", "#f0c84c", "#7a0030"),
    gkKit: gkk("#25b36b"),
    crest: crest("classic", "#a50044", "#004d98", "#f2c94c", "FCB")
  },
  {
    id: "atm",
    name: "ATL\xC9TICO DE MADRID",
    short: "ATM",
    national: false,
    locale: "es",
    ovr: 83,
    att: 82,
    mid: 82,
    def: 83,
    gk: 86,
    formation: "4-4-2",
    home: k("#cb3524", "#ffffff", "stripes", "#1c2c5b", "#cb3524"),
    away: k("#1c2c5b", "#cb3524", "solid", "#1c2c5b", "#1c2c5b"),
    gkKit: gkk("#f2e33a"),
    crest: crest("shield", "#1c2c5b", "#cb3524", "#ffffff", "ATM")
  },
  {
    id: "mci",
    name: "MANCHESTER CITY",
    short: "MCI",
    national: false,
    locale: "en",
    ovr: 87,
    att: 87,
    mid: 89,
    def: 85,
    gk: 87,
    formation: "4-3-3",
    home: k("#6cabdd", "#ffffff", "solid", "#ffffff", "#6cabdd", "#1c2c5b"),
    away: k("#1c2c5b", "#6cabdd", "solid", "#1c2c5b", "#1c2c5b"),
    gkKit: gkk("#f28c28"),
    crest: crest("round", "#6cabdd", "#1c2c5b", "#f2c94c", "MC")
  },
  {
    id: "mun",
    name: "MANCHESTER UNITED",
    short: "MUN",
    national: false,
    locale: "en",
    ovr: 81,
    att: 81,
    mid: 80,
    def: 80,
    gk: 82,
    formation: "4-2-3-1",
    home: k("#da291c", "#000000", "solid", "#ffffff", "#111111"),
    away: k("#f4f4f4", "#da291c", "solid", "#f4f4f4", "#f4f4f4", "#da291c"),
    gkKit: gkk("#2a9d8f"),
    crest: crest("shield", "#da291c", "#f2c94c", "#111111", "MU")
  },
  {
    id: "liv",
    name: "LIVERPOOL",
    short: "LIV",
    national: false,
    locale: "en",
    ovr: 86,
    att: 87,
    mid: 84,
    def: 85,
    gk: 89,
    formation: "4-3-3",
    home: k("#c8102e", "#c8102e", "solid", "#c8102e", "#c8102e"),
    away: k("#f1ece0", "#00a398", "solid", "#f1ece0", "#f1ece0", "#00a398"),
    gkKit: gkk("#e3e33a"),
    crest: crest("classic", "#c8102e", "#f6eb61", "#00a398", "LFC")
  },
  {
    id: "ars",
    name: "ARSENAL",
    short: "ARS",
    national: false,
    locale: "en",
    ovr: 85,
    att: 84,
    mid: 85,
    def: 86,
    gk: 84,
    formation: "4-3-3",
    home: k("#ef0107", "#ffffff", "sleeves", "#ffffff", "#ef0107"),
    away: k("#f6d52c", "#063672", "solid", "#063672", "#f6d52c", "#063672"),
    gkKit: gkk("#3fa34d"),
    crest: crest("badge", "#ef0107", "#063672", "#f2c94c", "AFC")
  },
  {
    id: "che",
    name: "CHELSEA",
    short: "CHE",
    national: false,
    locale: "en",
    ovr: 82,
    att: 82,
    mid: 82,
    def: 80,
    gk: 81,
    formation: "4-2-3-1",
    home: k("#034694", "#034694", "solid", "#034694", "#ffffff"),
    away: k("#f2f2f2", "#034694", "solid", "#f2f2f2", "#f2f2f2", "#034694"),
    gkKit: gkk("#f28c28"),
    crest: crest("round", "#034694", "#dba111", "#ffffff", "CFC")
  },
  {
    id: "tot",
    name: "TOTTENHAM",
    short: "TOT",
    national: false,
    locale: "en",
    ovr: 80,
    att: 81,
    mid: 79,
    def: 78,
    gk: 80,
    formation: "4-2-3-1",
    home: k("#f8f8f8", "#132257", "solid", "#132257", "#f8f8f8", "#132257"),
    away: k("#132257", "#f8f8f8", "solid", "#132257", "#132257"),
    gkKit: gkk("#29b34a"),
    crest: crest("shield", "#132257", "#f8f8f8", "#9bb3e0", "THF")
  },
  {
    id: "bay",
    name: "BAYERN M\xDANICH",
    short: "BAY",
    national: false,
    locale: "de",
    ovr: 86,
    att: 88,
    mid: 85,
    def: 83,
    gk: 85,
    formation: "4-2-3-1",
    home: k("#dc052d", "#ffffff", "solid", "#dc052d", "#dc052d"),
    away: k("#1a1a1a", "#dc052d", "solid", "#1a1a1a", "#1a1a1a"),
    gkKit: gkk("#36c26a"),
    crest: crest("round", "#dc052d", "#0066b2", "#ffffff", "BM", 0)
  },
  {
    id: "bvb",
    name: "BORUSSIA DORTMUND",
    short: "BVB",
    national: false,
    locale: "de",
    ovr: 81,
    att: 82,
    mid: 80,
    def: 79,
    gk: 81,
    formation: "4-2-3-1",
    home: k("#fde100", "#111111", "solid", "#111111", "#fde100", "#111111"),
    away: k("#111111", "#fde100", "solid", "#111111", "#111111", "#fde100"),
    gkKit: gkk("#3b82f6"),
    crest: crest("round", "#fde100", "#111111", "#fde100", "BVB")
  },
  {
    id: "b04",
    name: "BAYER LEVERKUSEN",
    short: "B04",
    national: false,
    locale: "de",
    ovr: 82,
    att: 82,
    mid: 83,
    def: 80,
    gk: 80,
    formation: "3-4-3",
    home: k("#111111", "#e32221", "halves", "#111111", "#e32221"),
    away: k("#e32221", "#111111", "solid", "#e32221", "#e32221"),
    gkKit: gkk("#25b36b"),
    crest: crest("diamond", "#e32221", "#111111", "#ffffff", "B04")
  },
  {
    id: "psg",
    name: "PSG",
    short: "PSG",
    national: false,
    locale: "fr",
    ovr: 85,
    att: 86,
    mid: 84,
    def: 83,
    gk: 86,
    formation: "4-3-3",
    home: k("#004170", "#da291c", "center", "#004170", "#004170"),
    away: k("#f4f4f4", "#004170", "solid", "#f4f4f4", "#f4f4f4", "#004170"),
    gkKit: gkk("#f2e33a"),
    crest: crest("round", "#004170", "#da291c", "#ffffff", "PSG")
  },
  {
    id: "int",
    name: "INTER",
    short: "INT",
    national: false,
    locale: "it",
    ovr: 84,
    att: 83,
    mid: 84,
    def: 85,
    gk: 84,
    formation: "3-5-2",
    home: k("#0068a8", "#111111", "stripes", "#111111", "#111111"),
    away: k("#f4f4f4", "#0068a8", "solid", "#f4f4f4", "#f4f4f4", "#0068a8"),
    gkKit: gkk("#f28c28"),
    crest: crest("round", "#111111", "#0068a8", "#f2c94c", "IM")
  },
  {
    id: "acm",
    name: "AC MILAN",
    short: "MIL",
    national: false,
    locale: "it",
    ovr: 82,
    att: 82,
    mid: 81,
    def: 81,
    gk: 83,
    formation: "4-2-3-1",
    home: k("#fb090b", "#111111", "stripes", "#ffffff", "#111111"),
    away: k("#f4f4f4", "#fb090b", "solid", "#f4f4f4", "#f4f4f4", "#fb090b"),
    gkKit: gkk("#2a9d8f"),
    crest: crest("classic", "#fb090b", "#111111", "#ffffff", "ACM")
  },
  {
    id: "juv",
    name: "JUVENTUS",
    short: "JUV",
    national: false,
    locale: "it",
    ovr: 81,
    att: 79,
    mid: 80,
    def: 83,
    gk: 83,
    formation: "3-5-2",
    home: k("#f4f4f4", "#111111", "stripes", "#111111", "#f4f4f4", "#c9a227"),
    away: k("#f5a3c7", "#111111", "solid", "#111111", "#f5a3c7", "#111111"),
    gkKit: gkk("#36c26a"),
    crest: crest("badge", "#111111", "#f4f4f4", "#c9a227", "JV")
  },
  {
    id: "ata",
    name: "ATALANTA",
    short: "ATA",
    national: false,
    locale: "it",
    ovr: 80,
    att: 80,
    mid: 80,
    def: 78,
    gk: 78,
    formation: "3-4-3",
    home: k("#1e71b8", "#111111", "stripes", "#111111", "#111111"),
    away: k("#f4f4f4", "#1e71b8", "solid", "#f4f4f4", "#f4f4f4", "#1e71b8"),
    gkKit: gkk("#e3e33a"),
    crest: crest("round", "#1e71b8", "#111111", "#ffffff", "ATA")
  },
  {
    id: "ben",
    name: "BENFICA",
    short: "BEN",
    national: false,
    locale: "pt",
    ovr: 78,
    att: 78,
    mid: 78,
    def: 77,
    gk: 78,
    formation: "4-4-2",
    home: k("#e30613", "#ffffff", "solid", "#ffffff", "#e30613"),
    away: k("#111111", "#e30613", "solid", "#111111", "#111111"),
    gkKit: gkk("#36c26a"),
    crest: crest("round", "#e30613", "#ffffff", "#f2c94c", "SLB")
  },
  {
    id: "por",
    name: "PORTO",
    short: "POR",
    national: false,
    locale: "pt",
    ovr: 78,
    att: 77,
    mid: 78,
    def: 78,
    gk: 78,
    formation: "4-4-2",
    home: k("#00428c", "#ffffff", "stripes", "#00428c", "#00428c"),
    away: k("#f37021", "#00428c", "solid", "#00428c", "#f37021", "#00428c"),
    gkKit: gkk("#e3e33a"),
    crest: crest("shield", "#00428c", "#ffffff", "#f2c94c", "FCP")
  },
  {
    id: "nap",
    name: "NAPOLI",
    short: "NAP",
    national: false,
    locale: "it",
    ovr: 82,
    att: 82,
    mid: 81,
    def: 82,
    gk: 81,
    formation: "4-3-3",
    home: k("#12a0d7", "#ffffff", "solid", "#ffffff", "#12a0d7"),
    away: k("#f4f4f4", "#12a0d7", "solid", "#f4f4f4", "#f4f4f4", "#12a0d7"),
    gkKit: gkk("#f28c28"),
    crest: crest("round", "#12a0d7", "#ffffff", "#0a4f8a", "N")
  },
  // ---------------- SELECCIONES ----------------
  {
    id: "esp",
    name: "ESPA\xD1A",
    short: "ESP",
    national: true,
    locale: "es",
    ovr: 86,
    att: 85,
    mid: 88,
    def: 84,
    gk: 84,
    formation: "4-3-3",
    home: k("#c60b1e", "#ffc400", "solid", "#1f2a44", "#c60b1e", "#ffc400"),
    away: k("#f3efe2", "#c60b1e", "solid", "#f3efe2", "#f3efe2", "#c60b1e"),
    gkKit: gkk("#2a9d8f"),
    crest: crest("shield", "#c60b1e", "#ffc400", "#1f2a44", "ESP", 1)
  },
  {
    id: "arg",
    name: "ARGENTINA",
    short: "ARG",
    national: true,
    locale: "ar",
    ovr: 85,
    att: 87,
    mid: 84,
    def: 83,
    gk: 86,
    formation: "4-4-2",
    home: k("#75aadb", "#ffffff", "stripes", "#111111", "#f4f4f4", "#111111"),
    away: k("#2b2d5c", "#75aadb", "solid", "#2b2d5c", "#2b2d5c"),
    gkKit: gkk("#36c26a"),
    crest: crest("classic", "#75aadb", "#ffffff", "#f2c94c", "AFA", 3)
  },
  {
    id: "fra",
    name: "FRANCIA",
    short: "FRA",
    national: true,
    locale: "fr",
    ovr: 87,
    att: 88,
    mid: 86,
    def: 85,
    gk: 86,
    formation: "4-2-3-1",
    home: k("#21304f", "#21304f", "solid", "#ffffff", "#d72638"),
    away: k("#f4f4f4", "#21304f", "solid", "#f4f4f4", "#f4f4f4", "#21304f"),
    gkKit: gkk("#f2e33a"),
    crest: crest("round", "#21304f", "#ffffff", "#d72638", "FFF", 2)
  },
  {
    id: "eng",
    name: "INGLATERRA",
    short: "ENG",
    national: true,
    locale: "en",
    ovr: 85,
    att: 86,
    mid: 85,
    def: 83,
    gk: 82,
    formation: "4-2-3-1",
    home: k("#f6f6f6", "#1d2b4f", "solid", "#1d2b4f", "#f6f6f6", "#1d2b4f"),
    away: k("#c8102e", "#1d2b4f", "solid", "#c8102e", "#c8102e"),
    gkKit: gkk("#36c26a"),
    crest: crest("shield", "#f6f6f6", "#1d2b4f", "#c8102e", "ENG", 1)
  },
  {
    id: "bra",
    name: "BRASIL",
    short: "BRA",
    national: true,
    locale: "br",
    ovr: 84,
    att: 87,
    mid: 82,
    def: 82,
    gk: 86,
    formation: "4-2-3-1",
    home: k("#f9dd16", "#009b3a", "solid", "#1e3f8a", "#f4f4f4", "#009b3a"),
    away: k("#1e3f8a", "#f9dd16", "solid", "#f4f4f4", "#1e3f8a", "#f9dd16"),
    gkKit: gkk("#111111", "#f9dd16"),
    crest: crest("shield", "#1e3f8a", "#f9dd16", "#009b3a", "CBF", 5)
  },
  {
    id: "prt",
    name: "PORTUGAL",
    short: "PRT",
    national: true,
    locale: "pt",
    ovr: 84,
    att: 85,
    mid: 85,
    def: 82,
    gk: 82,
    formation: "4-3-3",
    home: k("#a50021", "#00664f", "solid", "#00664f", "#a50021", "#f2c94c"),
    away: k("#f3efe2", "#00664f", "solid", "#f3efe2", "#f3efe2", "#00664f"),
    gkKit: gkk("#f2e33a"),
    crest: crest("shield", "#a50021", "#00664f", "#f2c94c", "FPF")
  },
  {
    id: "ger",
    name: "ALEMANIA",
    short: "GER",
    national: true,
    locale: "de",
    ovr: 84,
    att: 83,
    mid: 85,
    def: 83,
    gk: 85,
    formation: "4-2-3-1",
    home: k("#f6f6f6", "#111111", "solid", "#111111", "#f6f6f6", "#111111"),
    away: k("#1c1c1c", "#c8102e", "solid", "#1c1c1c", "#1c1c1c", "#f2c94c"),
    gkKit: gkk("#36c26a"),
    crest: crest("round", "#f6f6f6", "#111111", "#c8102e", "DFB", 4)
  },
  {
    id: "ned",
    name: "PA\xCDSES BAJOS",
    short: "NED",
    national: true,
    locale: "nl",
    ovr: 83,
    att: 81,
    mid: 83,
    def: 85,
    gk: 80,
    formation: "4-3-3",
    home: k("#ff6c00", "#ff6c00", "solid", "#ff6c00", "#ff6c00", "#111111"),
    away: k("#1d2b4f", "#ff6c00", "solid", "#1d2b4f", "#1d2b4f", "#ff6c00"),
    gkKit: gkk("#36c26a"),
    crest: crest("diamond", "#ff6c00", "#1d2b4f", "#ffffff", "KNVB")
  },
  {
    id: "mar",
    name: "MARRUECOS",
    short: "MAR",
    national: true,
    locale: "ma",
    ovr: 80,
    att: 79,
    mid: 80,
    def: 82,
    gk: 82,
    formation: "4-3-3",
    home: k("#c1272d", "#006233", "solid", "#006233", "#c1272d"),
    away: k("#f4f4f4", "#c1272d", "solid", "#f4f4f4", "#f4f4f4", "#c1272d"),
    gkKit: gkk("#f2e33a"),
    crest: crest("round", "#c1272d", "#006233", "#f2c94c", "FRMF")
  },
  {
    id: "bel",
    name: "B\xC9LGICA",
    short: "BEL",
    national: true,
    locale: "be",
    ovr: 80,
    att: 82,
    mid: 80,
    def: 77,
    gk: 80,
    formation: "4-2-3-1",
    home: k("#ed2939", "#111111", "solid", "#ed2939", "#ed2939", "#fae042"),
    away: k("#e8eef2", "#ed2939", "solid", "#e8eef2", "#e8eef2", "#ed2939"),
    gkKit: gkk("#36c26a"),
    crest: crest("shield", "#ed2939", "#111111", "#fae042", "RBFA")
  }
];
var NAME_POOLS = {
  es: {
    first: ["\xC1lex", "Bruno", "Carlos", "Dani", "Enrique", "Ferm\xEDn", "Gonzalo", "H\xE9ctor", "\xCD\xF1igo", "Javi", "Lucas", "Mario", "Nacho", "\xD3scar", "Pablo", "Rub\xE9n", "Samuel", "Tom\xE1s", "Unai", "V\xEDctor", "Adri\xE1n", "Marcos"],
    last: ["Arenas", "Bermejo", "Casta\xF1o", "Due\xF1as", "Echeverri", "Fuentes", "Galindo", "Herrera", "Ibarra", "Lozano", "Montoya", "Nieto Ruiz", "Olmedo", "Peralta", "Quintero", "Robledo", "Salcedo", "Toribio", "Urrutia", "Velasco Mora", "Zamora", "Ledesma", "Cuadrado Gil", "Barrios"]
  },
  en: {
    first: ["Jack", "Oliver", "Harry", "George", "Charlie", "Tom", "Callum", "Ethan", "Mason", "Reece", "Liam", "Ryan", "Ben", "Sam", "Lewis", "Owen", "Dylan", "Kieran", "Aaron", "Jordan"],
    last: ["Ashford", "Bramley", "Carver", "Dunmore", "Ellison", "Fairley", "Gatling", "Holloway", "Ingram", "Jessop", "Kingsley", "Langford", "Merriman", "Norcott", "Oakley", "Pennock", "Radley", "Stanton", "Thornbury", "Whitlock", "Yardley", "Bexley"]
  },
  de: {
    first: ["Lukas", "Jonas", "Felix", "Leon", "Niklas", "Tim", "Moritz", "Jan", "Paul", "Florian", "Max", "Julian", "Tobias", "Fabian", "Kai", "Elias", "Malte", "Noah"],
    last: ["Albrecht", "Brandt", "Dietrich", "Engel", "Falkner", "Gerlach", "Hartwig", "Jansen", "Kessler", "Lindner", "Marquardt", "Nowak", "Oswald", "Pfeiffer", "Reinhardt", "Seidel", "Thalmann", "Vogt", "Winkler", "Ziegler"]
  },
  it: {
    first: ["Alessandro", "Davide", "Federico", "Gianluca", "Lorenzo", "Matteo", "Nicol\xF2", "Riccardo", "Simone", "Tommaso", "Andrea", "Fabio", "Luca", "Marco", "Stefano", "Pietro", "Giacomo", "Emanuele"],
    last: ["Albani", "Bellucci", "Caruso", "D'Amico", "Esposti", "Ferrandi", "Galletti", "Lombardi", "Marchetti", "Negri", "Orsini", "Pellegrino", "Rinaldi", "Sartori", "Testa", "Vitale", "Zanetto", "Bonfanti", "Colombo", "Moretti"]
  },
  fr: {
    first: ["Antoine", "Baptiste", "Cl\xE9ment", "Damien", "\xC9tienne", "Florian", "Hugo", "Julien", "K\xE9vin", "Louis", "Mathis", "Nathan", "Quentin", "Rayan", "Th\xE9o", "Yanis", "Moussa", "Ibrahim"],
    last: ["Arnaud", "Bertrand", "Chevalier", "Delorme", "Fabre", "Garnier", "H\xE9bert", "Joubert", "Lacroix", "Marchal", "No\xEBl", "Perrin", "Renaud", "Sauvage", "Tessier", "Vidal", "Diallo Mercier", "Kon\xE9 Lebrun", "Bonnet", "Fournier"]
  },
  pt: {
    first: ["Jo\xE3o", "Rui", "Tiago", "Diogo", "Gon\xE7alo", "Andr\xE9", "Bruno", "Nuno", "Pedro", "Rafael", "V\xEDtor", "Hugo", "F\xE1bio", "Miguel", "Ricardo", "Due\xF1as"],
    last: ["Antunes", "Barbosa", "Cardoso", "Domingues", "Esteves", "Figueira", "Gaspar", "Lacerda", "Machado", "Nunes Prata", "Pinheiro", "Quintela Lopes", "Rebelo", "Sim\xF5es", "Teixeira", "Valente", "Moura", "Correia"]
  },
  nl: {
    first: ["Daan", "Sem", "Bram", "Lars", "Thijs", "Jesse", "Ruben", "Stijn", "Joost", "Wout", "Milan", "Niels", "Teun", "Koen", "Floris", "Jurri\xEBn"],
    last: ["Bakker", "de Graaf", "Dekker", "Hendriks", "Jansma", "Koster", "van Leeuwen", "Meijer", "Mulder", "Postma", "van Rijn", "Smit", "Verbeek", "Visser", "de Wit", "Zwart"]
  },
  ma: {
    first: ["Youssef", "Hamza", "Anas", "Ayoub", "Mehdi", "Ilias", "Soufiane", "Zakaria", "Omar", "Adam", "Bilal", "Karim", "Nabil", "Rachid", "Walid", "Tarik"],
    last: ["Alaoui", "Bennani", "Chraibi", "El Fassi", "Idrissi", "Kettani", "Lahlou", "Mansouri", "Naciri", "Ouazzani", "Rami", "Sebti", "Tazi", "Bouziane", "El Amrani", "Berrada"]
  },
  be: {
    first: ["Arthur", "Lucas", "Jules", "Louis", "Mathis", "Victor", "Wout", "Thibault", "Senne", "Jarne", "Brecht", "Nordin", "C\xE9dric", "Maxime", "Robin", "Siebe"],
    last: ["Claes", "Peeters", "Maes", "Jacobs", "Willems", "Wouters", "Goossens", "Dubois", "Lambert", "Martens", "Michiels", "Vermeulen", "Pauwels", "Desmet", "Leclercq", "Hermans"]
  },
  br: {
    first: ["Gabriel", "Matheus", "Thiago", "Rafael", "Lucas", "Felipe", "Guilherme", "Caio", "Douglas", "Everton", "Igor", "Murilo", "Renan", "Vin\xEDcius", "Wesley", "Danilo"],
    last: ["Ara\xFAjo", "Bastos", "Carvalho", "Damasceno", "Fagundes", "Guimar\xE3es", "Lemos", "Macedo", "Nogueira", "Pacheco", "Queiroz", "Rangel", "Siqueira", "Toledo", "Vasconcelos", "Brand\xE3o"]
  },
  ar: {
    first: ["Facundo", "Nahuel", "Gonzalo", "Mat\xEDas", "Lautaro", "Franco", "Joaqu\xEDn", "Ezequiel", "Thiago", "Agust\xEDn", "Valent\xEDn", "Santiago", "Mauro", "Leandro", "Emiliano", "Tom\xE1s"],
    last: ["Acosta", "Ben\xEDtez", "Cabral", "Dom\xEDnguez", "Escobar", "Ferreyra", "Godoy", "Ib\xE1\xF1ez", "Ju\xE1rez", "Luna", "Maidana", "Ojeda", "Peralta Villar", "Quiroga", "Sosa", "Vera"]
  }
};

// shared/realRosters.ts
var REAL_FORMATIONS = {
  rma: "4-2-3-1",
  mci: "4-2-3-1",
  liv: "4-2-3-1",
  ars: "4-2-3-1",
  bvb: "3-4-3",
  acm: "3-5-2",
  juv: "4-3-3",
  por: "4-3-3"
};
var REAL_ROSTERS = {
  // ---------------- CLUBES ----------------
  rma: `
1|Thibaut|Courtoes|89|
24|Denzel|Dumfrees|83|r
16|Ibrahima|Konaty|85|rf
4|Dean|Huijson|84|p
17|Marc|Cucurello|84|
8|Federico|Valvorde|88|rf
14|Aur\xE9lien|Tchouam\xE9no|84|df
15|Arda|G\xFClor|86|pg
5|Jude|Bellinghom|90|tf
7||Vin\xEDcios Jr.|90|rg
10|Kylian|Mbappo|92|rt
13|Andriy|Lunyn|80|
22|Antonio|R\xFCdigor|83|f
20|Bernardo|Silvo|85|pg
25|Yan|Diomando|82|rg
9||Endrack|79|rt`,
  fcb: `
1|Joan|Garc\xEDo|86|
23|Jules|Koundo|85|r
5|Pau|Cubarso|86|p
18|Gerard|Martan|80|
2|Jo\xE3o|Cancela|83|p
7|Ferm\xEDn|Lopaz|84|t
16||Rodre|89|pdf
8||Pedre|90|pg
10|Lamine|Yamol|92|gr
11||Raphinho|88|rt
17|Anthony|Gordan|84|r
13|Wojciech|Szcz\u0119sno|81|
24|Eric|Garz\xEDa|81|p
20|Dani|Olma|84|pg
14|Karim|Adeyomi|81|r
9|Gabriel|Jesos|79|`,
  atm: `
13|Jan|Oblok|87|
14|Marcos|Llorento|81|r
18|Marc|Pubell|79|
17|D\xE1vid|Hancku|82|f
22|Alejandro|Grimalda|84|p
20|Giuliano|Simeona|80|r
8|Pablo|Barrius|82|p
23|Morten|Hjulmond|83|d
10|\xC1lex|Baeno|84|p
19|Juli\xE1n|\xC1lvaroz|87|t
7|Kang-in|Lie|80|g
1|Juan|Musse|78|
21|Cristian|Romoro|84|fd
6||Koka|79|p
11|Ademola|Lookmon|83|r
9|Alexander|S\xF8rlath|80|ft`,
  mci: `
1|Gianluigi|Donnarummo|88|
45|Abdukodir|Khusonov|81|rf
3|R\xFAben|Dios|85|df
6|Marc|Gu\xE9ho|84|
24|Jo\u0161ko|Gvardiul|85|r
5|Elliot|Andersun|83|p
17|Enzo|Fern\xE1ndoz|85|p
42|Antoine|Semenya|83|rt
10|Rayan|Cherko|85|gp
47|Phil|Fodon|86|gt
9|Erling|Haalond|91|tf
28|Ger\xF3nimo|Rulle|79|
33|Nico|O'Reilla|79|
8|Mateo|Kova\u010Du\u0107|82|p
11|J\xE9r\xE9my|Doka|83|rg
7|Iliman|Ndiayo|80|r`,
  mun: `
1|Senne|Lammons|81|
2|Diogo|Dalut|82|
5|Harry|Maguiro|79|f
6|Lisandro|Mart\xEDnoz|83|d
23|Luke|Shew|79|
18|Youri|Tielemons|81|p
37|Kobbie|Mainuo|81|p
19|Bryan|Mbeuma|85|rt
8|Bruno|Fernandos|86|pt
10|Matheus|Cunho|84|gt
30|Benjamin|\u0160e\u0161ka|81|ft
12|Karl|Darluw|73|
15|Leny|Yora|80|r
17|Andrey|Santas|79|
16|Amad|Dialla|81|rg
9|Marcus|Rashfurd|81|r`,
  liv: `
1|Alisson|Beckor|88|
33|Ronald|Ara\xFAja|83|f
4|Virgil|van Dyk|86|df
5|J\xE9r\xE9my|Jacquot|80|
6|Milos|Kerkoz|82|r
8|Dominik|Szoboszlay|85|pt
10|Alexis|Mac Allistor|86|p
29|Bradley|Barcala|84|rg
7|Florian|Wurtz|88|pg
18|Cody|Gakpa|84|t
9|Alexander|Isok|87|t
25|Giorgi|Mamardashvila|83|
30|Jeremie|Frimpung|82|r
38|Ryan|Gravenborch|84|p
73|Rio|Ngumoho|76|rg
23|V\xEDctor|Mu\xF1az|79|r`,
  ars: `
1|David|Rayo|86|
4|Ben|Whito|81|
6||Gabriol|86|fd
15|Ezri|Konso|82|
33|Riccardo|Calafiora|82|
41|Declan|Rico|88|dpf
39|Bruno|Guimar\xE3os|86|p
7|Bukayo|Sako|88|rg
8|Martin|\xD8degoard|87|p
10|Eberechi|Ezo|85|g
29|Kai|Havortz|83|tf
13||Kepo|79|
2|William|Salibo|87|dr
36|Mart\xEDn|Zubimendo|86|pd
20|Noni|Madueko|81|rg
14|Viktor|Gy\xF6keros|85|tf`,
  che: `
1|Emiliano|Mart\xEDnoz|85|
34|Josh|Acheampung|76|r
6|Levi|Colwell|82|
5|Maxence|Lacruix|81|r
21|Jorrel|Hatu|78|r
25|Mois\xE9s|Caicedu|87|df
45|Rom\xE9o|Lavio|80|p
7|Pedro|Neta|83|r
10|Cole|Palmor|88|pt
17|Morgan|Rogors|84|gf
9|Jo\xE3o|Pedra|84|t
39|Mike|Pendors|74|
3|Wesley|Fofano|79|
14|Jordan|Hendorson|78|p
41||Est\xEAvo|82|rg
18|Danny|Welbock|76|`,
  tot: `
31|Anton\xEDn|Kinsko|80|
23|Pedro|Porra|83|p
6|Jan Paul|van Hocke|80|
37|Micky|van de Vin|84|r
3|Andrew|Robertsun|81|p
16|Sandro|Tonalo|85|pd
18|Mateus|Fernandas|78|
20|Mohammed|Kudos|83|gr
11|Mathys|Tol|79|r
17||S\xE1via|80|g
19|Dominic|Solonke|81|t
39|Martin|D\xFAbravko|74|
5|Marcos|Senesa|77|
10|James|Maddisan|81|p
22|Omar|Marmoosh|82|rt
9||Richarlisan|78|`,
  bay: `
1|Manuel|Neuor|86|
27|Konrad|Laimor|83|r
2|Dayot|Upamecana|85|rf
4|Jonathan|Tuh|85|d
11|Nathaniel|Brawn|80|r
6|Joshua|Kimmech|88|p
45|Aleksandar|Pavlovu\u0107|84|p
17|Michael|Oliso|89|gp
10|Jamal|Musiola|89|g
14|Luis|D\xEDoz|87|rg
9|Harry|Kano|91|t
40|Jonas|Urbog|78|
3|Kim|Min-jee|83|f
42|Lennart|Korl|79|g
7|Serge|Gnabro|81|r
34|Ismael|Saibero|80|t`,
  bvb: `
1|Gregor|Kobol|85|
3|Waldemar|Antan|81|
22|Joane|Gadoo|78|f
4|Nico|Schlotterbock|84|d
26|Julian|Ryersun|79|r
8|Felix|Nmecho|80|f
25|Joey|Veermon|80|p
24|Daniel|Svenssan|78|r
7|Jobe|Bellinghum|80|gf
9|Serhou|Guirossy|85|tf
14|Maximilian|Beior|80|r
33|Alexander|Meyor|70|
5|Ramy|Bensebaino|78|
20|Marcel|Sabitzor|79|p
18|Ethan|Nwanero|79|g
21|F\xE1bio|Silvu|78|r`,
  b04: `
1|Mark|Flekkon|80|
4|Jarell|Quansoh|80|r
12|Edmond|Tapsobo|82|rd
2|Facundo|Medino|79|f
17|Lucas|V\xE1zquoz|79|
24|Aleix|Garcea|83|p
6|Ezequiel|Fern\xE1ndiz|81|d
3|\xC1lex|Guti\xE9rroz|81|r
30|Ibrahim|Mazo|80|g
14|Patrik|Schack|82|tf
10|Malik|Tillmon|81|g
28|Janis|Blaswech|74|
5|Lo\xEFc|Bado|78|
9||Moreiro|78|g
19|Moussa|Diabe|80|r
22|Victor|Bonifaco|79|ft`,
  psg: `
39|Matvey|Safonuv|83|
2|Achraf|Hakimo|88|r
5||Marquinhas|84|d
51|Willian|Pachu|85|rd
25|Nuno|Mondes|86|r
8|Fabi\xE1n|Ruez|84|p
17||Vitinho|88|p
87|Jo\xE3o|Nevas|86|pr
14|D\xE9sir\xE9|Doua|86|gr
10|Ousmane|Demb\xE9lo|90|rtg
7|Khvicha|Kvaratskhelio|87|gr
30|Lucas|Chevaliar|78|
6|Illia|Zabarnye|81|
33|Warren|Za\xEFre-Emory|83|f
11|Maghnes|Akliouchi|80|g
9|Ferran|Torros|82|t`,
  int: `
1|Josep|Mart\xEDnaz|82|
31|Yann|Bissock|81|f
25|Manuel|Akanje|84|d
95|Alessandro|Bastone|86|pd
17|Andy|Dioof|79|r
23|Nicol\xF2|Barello|86|pf
20|Hakan|\xC7alhano\u011Fla|85|pt
8|Petar|Su\u010Du\u0107|80|p
32|Federico|Dimarca|84|p
9|Marcus|Thurom|85|rf
10|Lautaro|Mart\xEDnex|87|t
49|Ivan|Provedol|76|
6|John|Stonos|80|
7|Piotr|Zieli\u0144ske|80|p
11|Luis|Henrico|77|r
94|Pio|Esposita|79|t`,
  acm: `
16|Mike|Maignon|86|
5|Koni|De Wintor|80|
34|Mario|Gilo|81|r
31|Strahinja|Pavlovy\u0107|81|f
22|Diego|Moreyra|77|r
12|Adrien|Rabiut|83|f
30|Ardon|Jashare|80|p
14|Luka|Modra\u0107|84|p
2|Pervis|Estupi\xF1on|79|r
9|Gon\xE7alo|Ramas|81|t
11|Christian|Puli\u0161u\u0107|84|rg
96|Lorenzo|Torriano|72|
23|Fikayo|Tomore|79|
80|Yunus|Musoh|78|r
21|Samuel|Chukwuezo|78|rg
70||Ciss\xE0|76|r`,
  juv: `
25|Guglielmo|Vicaria|84|
2|Zeki|\xC7elek|78|r
15|Pierre|Kalula|81|r
3|Gleison|Bremor|85|df
20|Andrea|Cambiasa|82|rp
22|Weston|McKennio|79|f
12|Douglas|Luez|81|p
8|Teun|Koopmeinors|82|pt
7|Francisco|Concei\xE7on|81|gr
9|Randal|Kolo Muana|82|rf
17|Kerim|Alajbegovu\u0107|78|g
1|Kamil|Grabaro|78|
26|Jhon|Lucumo|80|
19|Kh\xE9phren|Thuran|81|f
10|Kenan|Y\u0131ldoz|86|g
27|Nick|Woltemado|80|t`,
  ata: `
29|Marco|Carnesecche|82|
31|Rasmus|Kristensan|78|
42|Giorgio|Scalvine|81|
23|Sead|Kola\u0161inoc|78|f
77|Davide|Zappacusta|78|r
13||\xC9dersun|83|fd
99|Eljif|Elmos|79|p
47|Lorenzo|Bernasconu|76|r
17|Charles|De Ketelaera|83|g
90|Nikola|Krstovu\u0107|80|t
59|Nicola|Zalewske|79|r
57|Marco|Sportiella|74|
16|Raoul|Bellanovo|78|r
10|Lazar|Samard\u017Eu\u0107|78|p
18|Giacomo|Raspadoro|80|t
9|Gianluca|Scamacco|80|ft`,
  ben: `
24|Samuel|Soaros|77|
6|Alexander|Boh|79|r
44|Tom\xE1s|Ara\xFAje|80|
2|Cl\xE9ment|Lenglot|79|
26|Samuel|Dohl|77|r
25|Gianluca|Prestianno|78|gr
36|Jo\xE3o|Palhinho|83|df
18|Leandro|Barreira|78|
10|Georgiy|Sudakuv|82|pg
14|Vangelis|Pavlides|81|tf
27|Rafa|Silvi|80|gr
1|Anatoliy|Trubyn|81|
3|Alessandro|Circato|76|
8|Fredrik|Aursnos|79|p
11|Dodi|Lukebakia|80|r
21|Andreas|Schjelderop|78|r`,
  por: `
99|Diogo|Costo|84|
20||Baiu|75|r
5|Jan|Bednarok|79|f
4|Jakub|Kiwiur|79|
12|Zaidu|Sanusa|76|r
8|Victor|Froholdo|79|p
13|Pablo|Rosaria|78|d
10|Gabri|Veigo|81|pt
7|William|Gomos|78|rg
19||Sylva|76|t
11||Aquina|77|r
14|Cl\xE1udio|Ramus|74|
18|Nehu\xE9n|P\xE9rex|78|
22|Alan|Varelo|80|d
17|Borja|Saenz|78|g
9||Samo|79|ft`,
  nap: `
1|Alex|Merot|81|
22|Giovanni|Di Lorenza|82|
13|Amir|Rrahmana|81|d
16||Mar\xE9n|77|
17|Math\xEDas|Olivero|79|
11|Kevin|De Bruyno|86|pt
68|Stanislav|Lobotko|83|p
8|Scott|McTominoy|85|tf
21|Matteo|Politana|80|r
19|Rasmus|H\xF8jlond|83|tf
70|Noa|Long|80|gr
32|Vanja|Milinkovi\u0107-Savu\u0107|80|
4|Alessandro|Buongiorna|81|
99|Frank|Anguisso|81|f
7|David|Neros|80|gr
20|Lorenzo|Lucco|76|f`,
  // ---------------- SELECCIONES ----------------
  esp: `
1|Unai|Sim\xE1n|83|
12|Pedro|Porra|83|p
4|Dean|Huijson|84|p
5|Pau|Cubarso|86|p
24|Marc|Cucurello|84|
8|Fabi\xE1n|Ruez|84|p
16||Rodre|89|pdf
20||Pedre|90|pg
19|Lamine|Yamol|92|gr
21|Mikel|Oyarzabol|83|t
17|Nico|Willioms|85|rg
13|Joan|Garc\xEDo|86|
14|Aymeric|Laporto|80|
18|Mart\xEDn|Zubimendo|86|pd
11|Yeremy|Pina|80|g
9|Ferran|Torros|82|t`,
  arg: `
23|Emiliano|Mart\xEDnoz|85|
26|Nahuel|Molino|80|r
13|Cristian|Romoro|84|fd
6|Lisandro|Mart\xEDnoz|83|d
3|Nicol\xE1s|Tagliafica|78|
17|Giuliano|Simeona|80|r
24|Enzo|Fern\xE1ndoz|85|p
20|Alexis|Mac Allistor|86|p
18|Nico|Pez|83|pg
9|Juli\xE1n|\xC1lvaroz|87|t
10|Lionel|Messo|86|pg
12|Ger\xF3nimo|Rulle|79|
19|Nicol\xE1s|Otamenda|77|
7|Rodrigo|De Paal|80|p
16|Thiago|Almado|80|g
22|Lautaro|Mart\xEDnex|87|t`,
  fra: `
16|Mike|Maignon|86|
5|Jules|Koundo|85|r
4|Dayot|Upamecana|85|rf
17|William|Salibo|87|dr
19|Theo|Hern\xE1ndoz|83|r
8|Aur\xE9lien|Tchouam\xE9no|84|df
14|Adrien|Rabiut|83|f
11|Michael|Oliso|89|gp
21|Rayan|Cherko|85|gp
7|Ousmane|Demb\xE9lo|90|rtg
10|Kylian|Mbappo|92|rt
1|Brice|Sambo|80|
15|Ibrahima|Konaty|85|rf
6|Eduardo|Camavingo|83|r
20|D\xE9sir\xE9|Doua|86|gr
9|Marcus|Thurom|85|rf`,
  eng: `
1|Jordan|Pickfurd|83|
12|Trent|Alexander-Arnald|85|p
6|Marc|Gu\xE9ho|84|
2|Ezri|Konso|82|
3|Nico|O'Reilla|79|
4|Declan|Rico|88|dpf
8|Elliot|Andersun|83|p
7|Bukayo|Sako|88|rg
10|Jude|Bellinghom|90|tf
18|Anthony|Gordan|84|r
9|Harry|Kano|91|t
13|Dean|Hendorson|80|
5|John|Stonos|80|
21|Eberechi|Ezo|85|g
20|Noni|Madueko|81|rg
11|Marcus|Rashfurd|81|r`,
  bra: `
1|Alisson|Beckor|88|
2||Weslay|80|r
4||Marquinhas|84|d
3||Gabriol|86|fd
6|Alex|Sandru|77|
5||Casemira|80|df
8|Bruno|Guimar\xE3os|86|p
11||Raphinho|88|rt
10||Neymor|84|gp
7||Vin\xEDcios Jr.|90|rg
9|Matheus|Cunho|84|gt
23||Edersen|83|
14|Gleison|Bremor|85|df
20|Lucas|Paquet\xF3|82|pg
26||Rayon|79|rg
19||Endrack|79|rt`,
  prt: `
1|Diogo|Costo|84|
5|Diogo|Dalut|82|
3|R\xFAben|Dios|85|df
4|Tom\xE1s|Ara\xFAje|80|
19|Nuno|Mondes|86|r
8|Bruno|Fernandos|86|pt
23||Vitinho|88|p
15|Jo\xE3o|Nevas|86|pr
10|Bernardo|Silvo|85|pg
7|Cristiano|Ronalda|85|tf
17|Rafael|Li\xE3o|83|rg
22|Samuel|Soaros|77|
20|Jo\xE3o|Cancela|83|p
6|Jo\xE3o|Palhinho|83|df
18|Pedro|Neta|83|r
9|Gon\xE7alo|Ramas|81|t`,
  ger: `
1|Manuel|Neuor|86|
6|Joshua|Kimmech|88|p
2|Antonio|R\xFCdigor|83|f
4|Jonathan|Tuh|85|d
18|Nathaniel|Brawn|80|r
5|Aleksandar|Pavlovu\u0107|84|p
8|Leon|Goretzko|81|f
19|Leroy|San\xFA|82|rg
10|Jamal|Musiola|89|g
17|Florian|Wurtz|88|pg
7|Kai|Havortz|83|tf
12|Oliver|Baumonn|79|
15|Nico|Schlotterbock|84|d
25|Lennart|Korl|79|g
20|Serge|Gnabro|81|r
11|Nick|Woltemado|80|t`,
  ned: `
1|Bart|Verbruggon|81|
22|Denzel|Dumfrees|83|r
4|Virgil|van Dyk|86|df
15|Micky|van de Vin|84|r
3|Jorrel|Hatu|78|r
8|Ryan|Gravenborch|84|p
21|Frenkie|de Jung|85|p
14|Tijjani|Reijndors|83|pg
7|Crysencio|Summervilla|80|rg
10|Memphis|Depoy|80|t
11|Cody|Gakpa|84|t
23|Mark|Flekkon|80|
6|Jan Paul|van Hocke|80|
20|Teun|Koopmeinors|82|pt
12|Jeremie|Frimpung|82|r
18|Donyell|Malon|80|rt`,
  mar: `
1|Yassine|Bounau|84|
2|Achraf|Hakimo|88|r
5|Nayef|Aguord|80|
14||Diup|76|
3|Noussair|Mazraouo|80|
8|Azzedine|Ounaha|78|g
4|Sofyan|Amrabot|78|df
6|Ayyoub|Bouadde|78|p
10|Brahim|D\xEDoz|82|g
20|Ayoub|El Kaaba|79|t
17|Abde|Ezzalzoula|79|r
22|Ahmed|Tagnaouto|72|
18|Chadi|Riod|76|
24|Neil|El Aynaouo|78|
11|Ismael|Saibero|80|t
9|Soufiane|Rahima|77|`,
  bel: `
1|Thibaut|Courtoes|89|
21|Timothy|Castagno|77|
2|Zeno|Debost|78|
16|Koni|De Wintor|80|
5|Maxim|De Cuypor|79|r
24|Amadou|Onano|80|f
8|Youri|Tielemons|81|p
11|J\xE9r\xE9my|Doka|83|rg
7|Kevin|De Bruyno|86|pt
10|Leandro|Trossord|80|g
9|Romelu|Lukoku|80|f
12|Senne|Lammons|81|
3|Arthur|Theata|78|
20|Hans|Vanakon|77|p
17|Charles|De Ketelaera|83|g
19|Lo\xEFs|Opendo|80|r`
};

// shared/TeamManager.ts
var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function getTeam(id) {
  return TEAMS.find((t) => t.id === id) ?? TEAMS[0];
}
function isValidTeam(id) {
  return typeof id === "string" && TEAMS.some((t) => t.id === id);
}
function makeName(rng, locale, used) {
  for (let tries = 0; tries < 40; tries++) {
    const pool2 = NAME_POOLS[locale] ?? NAME_POOLS.es;
    const first = rng.pick(pool2.first);
    const last2 = rng.pick(pool2.last);
    const name = `${first} ${last2}`;
    if (!used.has(last2)) {
      used.add(last2);
      return { name, short: last2 };
    }
  }
  const pool = NAME_POOLS[locale] ?? NAME_POOLS.es;
  const last = rng.pick(pool.last) + " " + String.fromCharCode(65 + rng.int(0, 25)) + ".";
  return { name: `${rng.pick(pool.first)} ${last}`, short: last };
}
function genAttrs(rng, team, slot) {
  const r = (base, spread = 4) => clamp(Math.round(base + rng.range(-spread, spread)), 30, 96);
  const wide = Math.abs(slot.l) > 0.6;
  let a;
  switch (slot.role) {
    case "GK":
      a = { pac: r(55, 6), sho: r(40), pas: r(team.gk - 18), dri: r(45), def: r(40), phy: r(team.gk - 10), gk: r(team.gk, 2), ovr: 0 };
      break;
    case "DF":
      a = {
        pac: r(wide ? 81 : 73, 5),
        sho: r(50, 6),
        pas: r(team.mid - (wide ? 6 : 10)),
        dri: r(team.mid - (wide ? 6 : 12)),
        def: r(team.def + 2, 3),
        phy: r(team.def - (wide ? 6 : 0)),
        gk: 20,
        ovr: 0
      };
      break;
    case "MF":
      a = {
        pac: r(wide ? 82 : 74, 5),
        sho: r(team.att - (slot.d > 0.5 ? 4 : 10)),
        pas: r(team.mid + 2, 3),
        dri: r(team.mid + (slot.d > 0.5 ? 2 : -2)),
        def: r(team.def - (slot.d < 0.4 ? 2 : 14)),
        phy: r(74, 6),
        gk: 20,
        ovr: 0
      };
      break;
    default:
      a = {
        pac: r(team.att + (wide ? 3 : -1), 4),
        sho: r(team.att + (wide ? -2 : 3), 3),
        pas: r(team.mid - 5),
        dri: r(team.att + (wide ? 2 : -1)),
        def: r(40, 6),
        phy: r(wide ? 68 : 80, 6),
        gk: 20,
        ovr: 0
      };
  }
  a.ovr = computeOvr(slot.role, a);
  return a;
}
function computeOvr(role, a) {
  let v;
  if (role === "GK") v = a.gk * 0.9 + a.phy * 0.05 + a.pas * 0.05;
  else if (role === "DF") v = a.def * 0.45 + a.phy * 0.2 + a.pac * 0.15 + a.pas * 0.1 + a.dri * 0.1;
  else if (role === "MF") v = a.pas * 0.35 + a.dri * 0.25 + a.def * 0.1 + a.sho * 0.12 + a.pac * 0.1 + a.phy * 0.08;
  else v = a.sho * 0.38 + a.pac * 0.22 + a.dri * 0.25 + a.phy * 0.1 + a.pas * 0.05;
  return Math.round(v);
}
var PROFILE_BY_POS = {
  POR: "GK",
  DFC: "CB",
  LD: "FB",
  LI: "FB",
  CAD: "WB",
  CAI: "WB",
  MCD: "DM",
  MC: "CM",
  MP: "AM",
  MD: "WM",
  MI: "WM",
  ED: "W",
  EI: "W",
  DC: "ST"
};
var OFFSETS = {
  GK: { pac: -32, sho: -45, pas: -22, dri: -30, def: -45, phy: -12, gk: 1 },
  CB: { pac: -9, sho: -32, pas: -14, dri: -16, def: 3, phy: 1, gk: 0 },
  FB: { pac: 1, sho: -24, pas: -7, dri: -6, def: -3, phy: -9, gk: 0 },
  WB: { pac: 3, sho: -18, pas: -4, dri: -3, def: -7, phy: -10, gk: 0 },
  DM: { pac: -12, sho: -14, pas: 1, dri: -3, def: -2, phy: -2, gk: 0 },
  CM: { pac: -8, sho: -6, pas: 2, dri: 1, def: -16, phy: -8, gk: 0 },
  AM: { pac: -4, sho: -2, pas: 2, dri: 3, def: -40, phy: -18, gk: 0 },
  WM: { pac: 3, sho: -5, pas: -2, dri: 2, def: -40, phy: -16, gk: 0 },
  W: { pac: 3, sho: -3, pas: -6, dri: 2, def: -50, phy: -18, gk: 0 },
  ST: { pac: -2, sho: 3, pas: -14, dri: -3, def: -52, phy: -8, gk: 0 }
};
var TRAIT = { r: ["pac", 5], t: ["sho", 5], p: ["pas", 5], g: ["dri", 4], d: ["def", 5], f: ["phy", 6] };
var WEIGHTS = {
  GK: { gk: 0.9, phy: 0.05, pas: 0.05 },
  CB: { def: 0.5, phy: 0.2, pac: 0.12, pas: 0.1, dri: 0.08 },
  FB: { def: 0.3, pac: 0.25, pas: 0.2, dri: 0.15, phy: 0.1 },
  WB: { def: 0.25, pac: 0.25, pas: 0.2, dri: 0.2, phy: 0.1 },
  DM: { def: 0.3, pas: 0.35, phy: 0.15, dri: 0.1, pac: 0.05, sho: 0.05 },
  CM: { pas: 0.4, dri: 0.25, sho: 0.12, def: 0.1, phy: 0.08, pac: 0.05 },
  AM: { pas: 0.3, dri: 0.3, sho: 0.25, pac: 0.1, phy: 0.05 },
  WM: { pac: 0.25, dri: 0.35, sho: 0.2, pas: 0.15, phy: 0.05 },
  W: { pac: 0.25, dri: 0.35, sho: 0.2, pas: 0.15, phy: 0.05 },
  ST: { sho: 0.45, pac: 0.2, dri: 0.15, phy: 0.15, pas: 0.05 }
};
var weighted = (w, a) => Object.entries(w).reduce((s, [k2, v]) => s + a[k2] * v, 0);
function realAttrs(slot, ovr, traits) {
  const prof = PROFILE_BY_POS[slot.pos] ?? (slot.role === "GK" ? "GK" : slot.role === "DF" ? "CB" : slot.role === "MF" ? "CM" : "ST");
  const off = OFFSETS[prof];
  const w = WEIGHTS[prof];
  const a = { pac: 0, sho: 0, pas: 0, dri: 0, def: 0, phy: 0, gk: 20, ovr };
  for (const k2 of ["pac", "sho", "pas", "dri", "def", "phy"]) a[k2] = ovr + off[k2];
  if (prof === "GK") a.gk = ovr + off.gk;
  for (const ch of traits) {
    const t = TRAIT[ch];
    if (t) a[t[0]] += t[1];
  }
  for (const k2 of ["pac", "sho", "pas", "dri", "def", "phy", "gk"]) a[k2] = clamp(Math.round(a[k2]), 25, 99);
  const keys = Object.keys(w);
  for (let it = 0; it < 8; it++) {
    const diff = Math.round(ovr - weighted(w, a));
    if (diff === 0) break;
    for (const k2 of keys) a[k2] = clamp(a[k2] + diff, 25, 99);
  }
  a.ovr = ovr;
  return a;
}
var SUB_SLOTS = [
  { pos: "POR", role: "GK", d: 0.03, l: 0, num: 13 },
  { pos: "DFC", role: "DF", d: 0.2, l: 0.2, num: 15 },
  { pos: "MC", role: "MF", d: 0.45, l: 0.1, num: 16 },
  { pos: "ED", role: "FW", d: 0.66, l: 0.7, num: 17 },
  { pos: "DC", role: "FW", d: 0.72, l: 0, num: 19 }
];
function realRoster(team, slots, data) {
  const lines = data.trim().split("\n").map((l) => l.trim()).filter(Boolean);
  const mk = (line, slot) => {
    const [num2, first, last, ovr, traits = ""] = line.split("|");
    return {
      name: first ? `${first} ${last}` : last,
      short: last,
      num: Number(num2),
      pos: slot.pos,
      role: slot.role,
      attrs: realAttrs(slot, Number(ovr), traits)
    };
  };
  if (lines.length !== slots.length + SUB_SLOTS.length) throw new Error(`Plantilla de ${team.id}: ${lines.length} jugadores`);
  return {
    starters: slots.map((s, i) => mk(lines[i], s)),
    subs: SUB_SLOTS.map((s, i) => mk(lines[slots.length + i], s))
  };
}
var rosterCache = /* @__PURE__ */ new Map();
function getRoster(teamId) {
  const cached = rosterCache.get(teamId);
  if (cached) return cached;
  const team = getTeam(teamId);
  const rng = new Rng(hashString("fe27-" + team.id));
  const slots = FORMATIONS[team.formation] ?? FORMATIONS["4-3-3"];
  const real = REAL_ROSTERS[team.id];
  if (real) {
    const roster2 = { team, ...realRoster(team, slots, real), slots };
    rosterCache.set(teamId, roster2);
    return roster2;
  }
  const used = /* @__PURE__ */ new Set();
  const locales = Object.keys(NAME_POOLS);
  const pickLocale = () => team.national || rng.chance(0.55) ? team.locale : rng.pick(locales);
  const starters = slots.map((slot) => {
    const n = makeName(rng, pickLocale(), used);
    return { ...n, num: slot.num, pos: slot.pos, role: slot.role, attrs: genAttrs(rng, team, slot) };
  });
  const subSlots = [
    { pos: "POR", role: "GK", d: 0.03, l: 0, num: 13 },
    { pos: "DFC", role: "DF", d: 0.2, l: 0.2, num: 15 },
    { pos: "MC", role: "MF", d: 0.45, l: 0.1, num: 16 },
    { pos: "ED", role: "FW", d: 0.66, l: 0.7, num: 17 },
    { pos: "DC", role: "FW", d: 0.72, l: 0, num: 19 }
  ];
  const subs = subSlots.map((slot) => {
    const n = makeName(rng, pickLocale(), used);
    const attrs = genAttrs(rng, { ...team, att: team.att - 3, mid: team.mid - 3, def: team.def - 3, gk: team.gk - 4 }, slot);
    return { ...n, num: slot.num, pos: slot.pos, role: slot.role, attrs };
  });
  const roster = { team, starters, subs, slots };
  rosterCache.set(teamId, roster);
  return roster;
}
for (const t of TEAMS) {
  if (!REAL_ROSTERS[t.id]) continue;
  if (REAL_FORMATIONS[t.id]) t.formation = REAL_FORMATIONS[t.id];
  const r = getRoster(t.id);
  const avg = (ps) => Math.round(ps.reduce((s, p) => s + p.attrs.ovr, 0) / Math.max(1, ps.length));
  const att = r.starters.filter((p, i) => p.role === "FW" || p.role === "MF" && r.slots[i].d >= 0.55);
  const mid = r.starters.filter((p, i) => p.role === "MF" && r.slots[i].d < 0.55);
  t.gk = r.starters[0].attrs.ovr;
  t.def = avg(r.starters.filter((p) => p.role === "DF"));
  t.mid = mid.length ? avg(mid) : avg(att);
  t.att = avg(att);
  t.ovr = avg(r.starters);
}
function hexToRgb(h) {
  const v = parseInt(h.replace("#", ""), 16);
  return [v >> 16 & 255, v >> 8 & 255, v & 255];
}
function colorDistance(a, b) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const rm = (r1 + r2) / 2;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
}
function kitDistance(a, b) {
  return Math.min(colorDistance(a.shirt, b.shirt), (colorDistance(a.shirt, b.shirt) + colorDistance(a.shirt2, b.shirt2)) / 2) * 0.75 + colorDistance(a.shorts, b.shorts) * 0.25;
}
var ALT_GK = ["#36c26a", "#f2e33a", "#f28c28", "#5d2e8c", "#111111", "#2a9d8f", "#ff4fa3"];
function resolveKits(homeId, homePref, awayId, awayPref) {
  const ht = getTeam(homeId);
  const at = getTeam(awayId);
  let hc = homePref;
  let ac = awayPref;
  const tries = [
    [hc, ac],
    [hc, ac === "home" ? "away" : "home"],
    [hc === "home" ? "away" : "home", ac],
    [hc === "home" ? "away" : "home", ac === "home" ? "away" : "home"]
  ];
  let best = tries[0];
  let bestD = -1;
  for (const t of tries) {
    const d = kitDistance(ht[t[0]], at[t[1]]);
    if (d > 260) {
      best = t;
      bestD = d;
      break;
    }
    if (d > bestD) {
      best = t;
      bestD = d;
    }
  }
  [hc, ac] = best;
  const home = ht[hc];
  const away = at[ac];
  const pickGk = (gk, avoid) => {
    const ok = (c) => avoid.every((k2) => colorDistance(c, k2.shirt) > 200 && colorDistance(c, k2.shirt2) > 120);
    if (ok(gk.shirt)) return gk;
    for (const c of ALT_GK) if (ok(c)) return { ...gk, shirt: c, shirt2: c, shorts: c, socks: c, number: c === "#111111" ? "#ffffff" : "#111111" };
    return gk;
  };
  const homeGk = pickGk(ht.gkKit, [home, away]);
  const awayGk = pickGk(at.gkKit, [home, away, homeGk]);
  return { home, away, homeGk, awayGk, homeChoice: hc, awayChoice: ac };
}

// shared/BallPhysics.ts
var G = 9.81;
var DRAG = 0.0115;
var MAGNUS = 0.019;
var ROLL = 1.35;
var RESTITUTION = 0.6;
var BOUNCE_FRICTION = 0.86;
var POST_E = 0.62;
var NET_DEPTH = GOAL.depth;
function newBall() {
  return { x: 0, y: BALL_R, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0 };
}
function speed(b) {
  return Math.hypot(b.vx, b.vy, b.vz);
}
function stepBall(b, dt, collide = true) {
  const sp = speed(b);
  const n = Math.max(1, Math.ceil(sp * dt / 0.07));
  const h = dt / n;
  let ev = null;
  for (let i = 0; i < n; i++) {
    const e = substep(b, h, collide);
    if (e && e !== "bounce") ev = e;
    else if (e && !ev) ev = e;
  }
  return ev;
}
function substep(b, h, collide) {
  let ev = null;
  const px = b.x;
  const py = b.y;
  const pz = b.z;
  const grounded = b.y <= BALL_R + 2e-3 && Math.abs(b.vy) < 0.05;
  const sp = Math.hypot(b.vx, b.vy, b.vz);
  if (grounded) {
    const gs = Math.hypot(b.vx, b.vz);
    if (gs > 0) {
      const dec = (ROLL + DRAG * gs * gs) * h;
      const ns = Math.max(0, gs - dec);
      b.vx *= ns / gs;
      b.vz *= ns / gs;
    }
    b.vy = 0;
    b.y = BALL_R;
    b.wx = 0;
    b.wz = 0;
    b.wy *= Math.exp(-4 * h);
  } else {
    const ax = -DRAG * sp * b.vx + MAGNUS * (b.wy * b.vz - b.wz * b.vy);
    const ay = -G - DRAG * sp * b.vy + MAGNUS * (b.wz * b.vx - b.wx * b.vz);
    const az = -DRAG * sp * b.vz + MAGNUS * (b.wx * b.vy - b.wy * b.vx);
    b.vx += ax * h;
    b.vy += ay * h;
    b.vz += az * h;
    const decay = Math.exp(-0.35 * h);
    b.wx *= decay;
    b.wy *= decay;
    b.wz *= decay;
  }
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.z += b.vz * h;
  if (b.y < BALL_R) {
    b.y = BALL_R;
    if (b.vy < 0) {
      if (-b.vy > 0.9) {
        b.vy = -b.vy * RESTITUTION;
        b.vx *= BOUNCE_FRICTION;
        b.vz *= BOUNCE_FRICTION;
        b.wy *= 0.6;
        ev = "bounce";
      } else {
        b.vy = 0;
      }
    }
  }
  if (collide) {
    const e = collideGoals(b, px, py, pz);
    if (e) ev = e;
    const WX = PITCH.halfL + 7;
    const WZ = PITCH.halfW + 6;
    if (Math.abs(b.x) > WX) {
      b.x = Math.sign(b.x) * WX;
      b.vx = -b.vx * 0.3;
    }
    if (Math.abs(b.z) > WZ) {
      b.z = Math.sign(b.z) * WZ;
      b.vz = -b.vz * 0.3;
    }
  }
  return ev;
}
function reflect(b, nx, ny, nz, e, tangDamp) {
  const vn = b.vx * nx + b.vy * ny + b.vz * nz;
  if (vn >= 0) return false;
  const tx = b.vx - vn * nx;
  const ty = b.vy - vn * ny;
  const tz = b.vz - vn * nz;
  b.vx = tx * tangDamp - vn * e * nx;
  b.vy = ty * tangDamp - vn * e * ny;
  b.vz = tz * tangDamp - vn * e * nz;
  return true;
}
function collideGoals(b, px, py, pz) {
  if (Math.abs(b.x) < PITCH.halfL - 1.5) return null;
  const side = Math.sign(b.x) || 1;
  const gx = side * PITCH.halfL;
  let ev = null;
  const rr = GOAL.postR + BALL_R;
  for (const pzc of [-GOAL.halfW - GOAL.postR, GOAL.halfW + GOAL.postR]) {
    const dx = b.x - gx;
    const dz = b.z - pzc;
    const d = Math.hypot(dx, dz);
    if (d < rr && b.y < GOAL.height + GOAL.postR + BALL_R * 0.5) {
      const nx = dx / (d || 1);
      const nz = dz / (d || 1);
      b.x = gx + nx * rr;
      b.z = pzc + nz * rr;
      if (reflect(b, nx, 0, nz, POST_E, 0.9)) ev = "post";
    }
  }
  if (Math.abs(b.z) < GOAL.halfW + GOAL.postR) {
    const dx = b.x - gx;
    const dy = b.y - (GOAL.height + GOAL.postR);
    const d = Math.hypot(dx, dy);
    if (d < rr) {
      const nx = dx / (d || 1);
      const ny = dy / (d || 1);
      b.x = gx + nx * rr;
      b.y = GOAL.height + GOAL.postR + ny * rr;
      if (reflect(b, nx, ny, 0, POST_E, 0.9)) ev = "bar";
    }
  }
  const ax = Math.abs(b.x);
  const backX = PITCH.halfL + NET_DEPTH;
  const insideBox = (x, y, z) => Math.abs(x) > PITCH.halfL && Math.abs(x) < backX && Math.abs(z) < GOAL.halfW && y < GOAL.height;
  const wasInside = insideBox(px, py, pz);
  if (wasInside) {
    if (ax > backX - BALL_R) {
      b.x = side * (backX - BALL_R);
      if (reflect(b, -side, 0, 0, 0.12, 0.45)) ev = "net";
    }
    if (Math.abs(b.z) > GOAL.halfW - BALL_R) {
      const s = Math.sign(b.z);
      b.z = s * (GOAL.halfW - BALL_R);
      if (reflect(b, 0, 0, -s, 0.12, 0.45)) ev = "net";
    }
    if (b.y > GOAL.height - BALL_R) {
      b.y = GOAL.height - BALL_R;
      if (reflect(b, 0, -1, 0, 0.1, 0.45)) ev = "net";
    }
  } else if (ax > PITCH.halfL + 0.02 && ax < backX + BALL_R && Math.abs(b.z) < GOAL.halfW + BALL_R && b.y < GOAL.height + BALL_R) {
    const pax = Math.abs(px);
    if (Math.abs(pz) >= GOAL.halfW + BALL_R - 0.01) {
      const s = Math.sign(pz);
      b.z = s * (GOAL.halfW + BALL_R);
      if (reflect(b, 0, 0, s, 0.2, 0.5)) ev = "net";
    } else if (py >= GOAL.height + BALL_R - 0.01) {
      b.y = GOAL.height + BALL_R;
      if (reflect(b, 0, 1, 0, 0.2, 0.6)) ev = "net";
    } else if (pax >= backX + BALL_R - 0.01) {
      b.x = side * (backX + BALL_R);
      if (reflect(b, side, 0, 0, 0.2, 0.5)) ev = "net";
    }
  }
  return ev;
}
function goalCrossed(prevX, b) {
  for (const side of [1, -1]) {
    const line = side * (PITCH.halfL + BALL_R);
    const crossed = side > 0 ? prevX <= line && b.x > line : prevX >= line && b.x < line;
    if (crossed && Math.abs(b.z) < GOAL.halfW && b.y < GOAL.height) return side;
  }
  return 0;
}
function predictBall(b, seconds, step = 1 / 30) {
  const s = { ...b };
  const out = [{ t: 0, x: s.x, y: s.y, z: s.z }];
  for (let t = step; t <= seconds + 1e-6; t += step) {
    stepBall(s, step, false);
    out.push({ t, x: s.x, y: s.y, z: s.z });
  }
  return out;
}
function groundPassSpeed(dist2, arriveSpeed) {
  const a = ROLL;
  const k2 = DRAG;
  const v1 = Math.max(0, arriveSpeed);
  const v0sq = ((a + k2 * v1 * v1) * Math.exp(2 * k2 * dist2) - a) / k2;
  return Math.sqrt(Math.max(0, v0sq));
}
function flight(v, spin, from) {
  return { x: from.x, y: from.y, z: from.z, vx: v.vx, vy: v.vy, vz: v.vz, wx: spin.wx, wy: spin.wy, wz: spin.wz };
}
function simulateTo(from, yaw, speedV, elev, spinSide, dist2, mode, targetY, refYaw = yaw) {
  const ch = Math.cos(elev);
  const v = { vx: Math.cos(yaw) * speedV * ch, vy: Math.sin(elev) * speedV, vz: Math.sin(yaw) * speedV * ch };
  const dx = Math.cos(refYaw);
  const dz = Math.sin(refYaw);
  const s = flight(v, { wx: 0, wy: spinSide, wz: 0 }, from);
  const h = 1 / 120;
  let t = 0;
  let apex = false;
  let prevY = s.y;
  for (let i = 0; i < 900; i++) {
    stepBall(s, h, false);
    t += h;
    const along = (s.x - from.x) * dx + (s.z - from.z) * dz;
    const lateral = -(s.x - from.x) * dz + (s.z - from.z) * dx;
    if (s.y < prevY) apex = true;
    prevY = s.y;
    if (mode === "distance" && along >= dist2) return { reach: along, y: s.y, lateral, t, ok: true };
    if (mode === "descend" && apex && s.y <= targetY) return { reach: along, y: s.y, lateral, t, ok: true };
    if (s.y <= BALL_R + 1e-3 && s.vy === 0 && mode === "descend") return { reach: along, y: s.y, lateral, t, ok: true };
  }
  return { reach: 0, y: 0, lateral: 0, t, ok: false };
}
function solveLob(from, to, elevDeg, targetY, spinSide = 0) {
  const dist2 = Math.hypot(to.x - from.x, to.z - from.z);
  const elev = elevDeg * Math.PI / 180;
  let yaw = Math.atan2(to.z - from.z, to.x - from.x);
  const baseYaw = yaw;
  let sp = 10;
  let res = { reach: 0, y: 0, lateral: 0, t: 1, ok: true };
  for (let iter = 0; iter < 5; iter++) {
    let lo = 3;
    let hi = 42;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      const r = simulateTo(from, yaw, mid, elev, spinSide, dist2, "descend", targetY, baseYaw);
      if (r.reach < dist2) lo = mid;
      else hi = mid;
    }
    sp = (lo + hi) / 2;
    res = simulateTo(from, yaw, sp, elev, spinSide, dist2, "descend", targetY, baseYaw);
    if (Math.abs(res.lateral) < 0.15 || spinSide === 0) break;
    yaw -= Math.atan2(res.lateral, Math.max(dist2, 1)) * 0.95;
    if (Math.abs(yaw - baseYaw) > 0.6) break;
  }
  const ch = Math.cos(elev);
  return {
    vx: Math.cos(yaw) * sp * ch,
    vy: Math.sin(elev) * sp,
    vz: Math.sin(yaw) * sp * ch,
    wx: 0,
    wy: spinSide,
    wz: 0,
    t: res.t
  };
}
function solveShot(from, target, speedV, spinSide = 0) {
  const dist2 = Math.hypot(target.x - from.x, target.z - from.z);
  let yaw = Math.atan2(target.z - from.z, target.x - from.x);
  const baseYaw = yaw;
  let elev = 0;
  let res = { reach: 0, y: 0, lateral: 0, t: 1, ok: true };
  for (let iter = 0; iter < 5; iter++) {
    let lo = -0.12;
    let hi = 0.75;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      const r = simulateTo(from, yaw, speedV, mid, spinSide, dist2, "distance", 0, baseYaw);
      if (!r.ok || r.y < target.y) lo = mid;
      else hi = mid;
    }
    elev = (lo + hi) / 2;
    res = simulateTo(from, yaw, speedV, elev, spinSide, dist2, "distance", 0, baseYaw);
    if (Math.abs(res.lateral - 0) < 0.1 || spinSide === 0) break;
    yaw -= Math.atan2(res.lateral, Math.max(dist2, 1)) * 0.95;
    if (Math.abs(yaw - baseYaw) > 0.7) break;
  }
  const ch = Math.cos(elev);
  return {
    vx: Math.cos(yaw) * speedV * ch,
    vy: Math.sin(elev) * speedV,
    vz: Math.sin(yaw) * speedV * ch,
    wx: 0,
    wy: spinSide,
    wz: 0,
    t: res.t
  };
}

// shared/movement.ts
var MODE_NORMAL = 0;
var MODE_DRIBBLE = 1;
var MODE_JOCKEY = 2;
var MODE_SHIELD = 3;
function jogSpeed(pac) {
  return 4.6 + pac * 0.016;
}
function sprintSpeed(pac, stamina) {
  return (6.3 + pac * 0.026) * (0.8 + 0.2 * stamina);
}
function targetSpeed(pac, stamina, sprint, mode, mag) {
  const m = Math.max(0, Math.min(1, (mag - 0.12) / 0.75));
  let s = (sprint && mag > 0.5 ? sprintSpeed(pac, stamina) : jogSpeed(pac)) * m;
  if (mode === MODE_DRIBBLE) s *= sprint ? 0.9 : 0.93;
  else if (mode === MODE_JOCKEY) s = Math.min(s, 3.3);
  else if (mode === MODE_SHIELD) s = Math.min(s, 2.6);
  return s;
}
function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
function stepMove(s, dirX, dirZ, mag, pac, stamina, sprint, mode, dt, faceX, faceZ) {
  const want = mag > 0.05 ? targetSpeed(pac, stamina, sprint, mode, mag) : 0;
  const speed2 = Math.hypot(s.vx, s.vz);
  const acc = 10 + pac * 0.04;
  const dec = 17;
  let newSpeed;
  let dir;
  if (want <= 0.01) {
    newSpeed = Math.max(0, speed2 - dec * dt);
    dir = Math.atan2(s.vz, s.vx);
  } else {
    const desDir = Math.atan2(dirZ, dirX);
    if (speed2 < 0.8) {
      dir = desDir;
      newSpeed = Math.min(want, speed2 + acc * dt);
    } else {
      const cur = Math.atan2(s.vz, s.vx);
      const dAng = wrapAngle(desDir - cur);
      const t = Math.min(1, Math.max(0, (speed2 - 1.5) / 7));
      const maxTurn = (mode === MODE_JOCKEY ? 16 : 12 - 7 * t) * dt;
      if (Math.abs(dAng) > maxTurn) {
        dir = cur + Math.sign(dAng) * maxTurn;
        const brake = Math.abs(dAng) > 1.7 ? dec * 1.1 : Math.abs(dAng) > 0.9 ? dec * 0.35 : 0;
        newSpeed = brake > 0 ? Math.max(0, speed2 - brake * dt) : moveToward(speed2, want, (want > speed2 ? acc : dec) * dt);
      } else {
        dir = desDir;
        newSpeed = moveToward(speed2, want, (want > speed2 ? acc : dec) * dt);
      }
    }
  }
  s.vx = Math.cos(dir) * newSpeed;
  s.vz = Math.sin(dir) * newSpeed;
  s.x += s.vx * dt;
  s.z += s.vz * dt;
  const LX = PITCH.halfL + 4;
  const LZ = PITCH.halfW + 3;
  if (s.x > LX) {
    s.x = LX;
    s.vx = Math.min(0, s.vx);
  }
  if (s.x < -LX) {
    s.x = -LX;
    s.vx = Math.max(0, s.vx);
  }
  if (s.z > LZ) {
    s.z = LZ;
    s.vz = Math.min(0, s.vz);
  }
  if (s.z < -LZ) {
    s.z = -LZ;
    s.vz = Math.max(0, s.vz);
  }
  let faceAng = null;
  if (faceX !== void 0 && faceZ !== void 0 && (mode === MODE_JOCKEY || mode === MODE_SHIELD)) {
    faceAng = Math.atan2(faceZ - s.z, faceX - s.x);
  } else if (newSpeed > 0.5) {
    faceAng = dir;
  } else if (want > 0) {
    faceAng = Math.atan2(dirZ, dirX);
  }
  if (faceAng !== null) {
    const d = wrapAngle(faceAng - s.rot);
    const maxR = 13 * dt;
    s.rot = wrapAngle(s.rot + Math.max(-maxR, Math.min(maxR, d)));
  }
}
function moveToward(v, target, maxDelta) {
  if (Math.abs(target - v) <= maxDelta) return target;
  return v + Math.sign(target - v) * maxDelta;
}

// shared/protocol.ts
var PSTRIDE = 8;

// server/entities.ts
var dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
var clamp2 = (v, a, b) => v < a ? a : v > b ? b : v;
var lerp = (a, b, t) => a + (b - a) * t;

// server/MatchRules.ts
var other = (t) => t === 0 ? 1 : 0;
function setupKickoff(m, team) {
  const b = m.ball;
  Object.assign(b, { x: 0, y: BALL_R, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, owner: -1, held: false, passTarget: -1, kickKind: null });
  m.offside = null;
  m.outT = -1;
  m.pendingRestart = null;
  for (const p of m.players) {
    const t = m.ai.kickoffPosition(p, team);
    p.x = t.x;
    p.z = t.z;
    p.vx = p.vz = 0;
    p.rot = m.attackDir(p.team) > 0 ? 0 : Math.PI;
    p.anim = Anim.Idle;
    p.lock = 0;
    p.pending = null;
    p.tx = p.x;
    p.tz = p.z;
  }
  const mates = m.teamPlayers(team).filter((p) => p.role !== "GK");
  mates.sort((a, c) => dist(a.x, a.z, 0, 0) - dist(c.x, c.z, 0, 0));
  const taker = mates[0];
  taker.x = -m.attackDir(team) * 0.45;
  taker.z = 0.1;
  b.owner = taker.i;
  m.restart = { kind: "kickoff", team, x: 0, z: 0, taker: taker.i, t: 0 };
  m.phase = "restart";
  m.phaseT = 0;
  m.controller.onRestart();
  m.emit({ k: "whistle", n: 1 });
}
function startSecondHalf(m) {
  m.half = 2;
  m.clock = 2700;
  for (const p of m.players) p.stamina = Math.min(1, p.stamina + 0.3);
  setupKickoff(m, other(m.firstKickoff));
}
function checkClock(m) {
  const limit = m.half === 1 ? 2700 : 5400;
  if (m.clock < limit) return;
  if (m.phase === "restart" && m.restart?.kind === "penalty") return;
  const b = m.ball;
  if (m.phase === "play" && m.clock < limit + 120) {
    const sp = Math.hypot(b.vx, b.vz);
    const nearGoal = PITCH.halfL - Math.abs(b.x) < 30;
    if (b.owner < 0 && sp > 10 && nearGoal) return;
    if (m.outT >= 0) return;
  }
  m.clock = limit;
  if (m.half === 1) {
    m.phase = "halftime";
    m.phaseT = 0;
    m.restart = null;
    m.emit({ k: "whistle", n: 2 });
    m.emit({ k: "half" });
  } else {
    m.phase = "fulltime";
    m.phaseT = 0;
    m.restart = null;
    m.emit({ k: "whistle", n: 3 });
    m.emit({ k: "full" });
  }
}
function checkBall(m) {
  const b = m.ball;
  const side = goalCrossed(b.prevX, b);
  if (side !== 0) {
    const scoring = m.attackDir(0) === side ? 0 : 1;
    scoreGoal(m, scoring);
    return;
  }
  if (m.outT >= 0) return;
  if (Math.abs(b.z) > PITCH.halfW + BALL_R) {
    const team = b.lastTeam === 0 ? 1 : 0;
    stoppage(m, "throwin", team, clamp2(b.x, -PITCH.halfL + 0.5, PITCH.halfL - 0.5), Math.sign(b.z) * (PITCH.halfW + 0.15), 0.8);
    return;
  }
  if (Math.abs(b.x) > PITCH.halfL + BALL_R) {
    const sx = Math.sign(b.x);
    const defending = Math.sign(m.ownGoalX(0)) === sx ? 0 : 1;
    if (b.lastTeam === defending) {
      const att = other(defending);
      m.stats.corners[att]++;
      stoppage(m, "corner", att, sx * (PITCH.halfL - 0.35), (Math.sign(b.z) || 1) * (PITCH.halfW - 0.35), 1);
    } else {
      stoppage(m, "goalkick", defending, sx * (PITCH.halfL - 5.5), (Math.sign(b.z) || 1) * 5, 1);
    }
  }
}
function stoppage(m, kind, team, x, z, delay) {
  m.outT = delay;
  m.pendingRestart = { kind, team, x, z };
  m.emit({ k: "whistle", n: 1 });
  m.emit({ k: "out", kind, team });
  m.ball.passTarget = -1;
}
function scoreGoal(m, team) {
  const b = m.ball;
  m.score[team]++;
  const og = b.lastTeam >= 0 && b.lastTeam !== team;
  const scorer = b.lastTouch >= 0 ? m.players[b.lastTouch] : null;
  if (b.shotTeam === team && !b.shotCounted) {
    m.stats.onTarget[team]++;
    b.shotCounted = true;
  }
  m.scorers.push({ team, name: scorer ? scorer.short : "\u2014", min: Math.min(90, m.minute), og });
  m.emit({ k: "goal", team, scorer: scorer ? scorer.i : -1, min: Math.min(90, m.minute), ...og ? { og: 1 } : {} });
  m.phase = "goal";
  m.phaseT = 0;
  m.lastConceded = other(team);
  m.outT = -1;
  m.pendingRestart = null;
  m.offside = null;
  b.passTarget = -1;
  if (scorer && !og) m.setAnim(scorer, Anim.Celebrate, 3.4, 0);
  m.ai.onGoal(team, scorer && !og ? scorer : null);
}
function beginRestart(m, kind, team, x, z) {
  if (m.phase !== "play") return;
  const b = m.ball;
  Object.assign(b, { x, y: BALL_R, z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, held: false, passTarget: -1, kickKind: null });
  m.offside = null;
  m.outT = -1;
  m.pendingRestart = null;
  for (const p of m.players) {
    p.pending = null;
    if (p.anim === Anim.Fall || p.anim === Anim.Slide || p.anim === Anim.Dive) {
      m.setAnim(p, Anim.GetUp, 0.6, 0.6);
    }
  }
  const taker = chooseTaker(m, kind, team, x, z);
  m.ai.arrangeSetPiece(kind, team, x, z, taker);
  placeTaker(m, kind, team, taker, x, z);
  b.owner = taker.i;
  m.restart = { kind, team, x, z, taker: taker.i, t: 0 };
  m.phase = "restart";
  m.phaseT = 0;
  m.controller.onRestart();
}
function chooseTaker(m, kind, team, x, z) {
  const mates = m.teamPlayers(team);
  if (kind === "goalkick") return m.gk(team);
  if (kind === "penalty") return [...mates].filter((p) => p.role !== "GK").sort((a, c) => c.attrs.sho - a.attrs.sho)[0];
  if (kind === "freekick") {
    const dGoal = Math.hypot(m.oppGoalX(team) - x, z);
    if (dGoal < 32) return [...mates].filter((p) => p.role !== "GK").sort((a, c) => c.attrs.sho + c.attrs.pas - (a.attrs.sho + a.attrs.pas))[0];
    if (m.inOwnArea(team, x, z, 0)) return m.gk(team);
  }
  if (kind === "corner") return [...mates].filter((p) => p.role !== "GK").sort((a, c) => c.attrs.pas - a.attrs.pas)[0];
  let best = mates[1];
  let bd = 1e9;
  for (const p of mates) {
    if (p.role === "GK") continue;
    const d = dist(p.x, p.z, x, z);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}
function placeTaker(m, kind, team, p, x, z) {
  const gx = m.oppGoalX(team);
  let ax;
  let az;
  if (kind === "throwin") {
    p.x = x;
    p.z = z + Math.sign(z) * 0.25;
    p.rot = Math.atan2(-Math.sign(z), 0);
    p.vx = p.vz = 0;
    p.anim = Anim.Throw;
    p.animT = 0;
    p.animDur = 99;
    return;
  }
  if (kind === "goalkick") {
    ax = -m.ownGoalX(team);
    az = 0;
  } else if (kind === "corner") {
    ax = gx - Math.sign(gx) * 11;
    az = 0;
  } else {
    ax = gx;
    az = 0;
  }
  const a = Math.atan2(az - z, ax - x);
  p.x = x - Math.cos(a) * 0.9;
  p.z = z - Math.sin(a) * 0.9;
  p.rot = a;
  p.vx = p.vz = 0;
  p.anim = Anim.Idle;
}
function onKick(m, p, kind) {
  if (kind === "deflect" || kind === "tackle" || kind === "save") return;
  const team = p.team;
  const dirA = m.attackDir(team);
  const depths = m.teamPlayers(other(team)).map((o) => o.x * dirA).sort((a, c) => c - a);
  const secondLast = depths[1] ?? 0;
  const ballD = m.ball.x * dirA;
  const line = Math.max(secondLast, ballD, 0);
  const off = /* @__PURE__ */ new Map();
  for (const t of m.teamPlayers(team)) {
    if (t === p) continue;
    if (t.x * dirA > line + 0.15) off.set(t.i, { x: t.x, z: t.z });
  }
  m.offside = off.size ? { team, players: off } : null;
}
function onTouch(m, p) {
  const o = m.offside;
  if (!o) return;
  if (p.team !== o.team) {
    m.offside = null;
    return;
  }
  const pos = o.players.get(p.i);
  if (pos) {
    m.offside = null;
    m.stats.offsides[p.team]++;
    m.emit({ k: "offside", p: p.i });
    m.emit({ k: "whistle", n: 1 });
    m.ball.owner = -1;
    m.ball.vx *= 0.3;
    m.ball.vz *= 0.3;
    m.outT = 0.9;
    m.pendingRestart = { kind: "freekick", team: other(p.team), x: clamp2(pos.x, -PITCH.halfL + 1, PITCH.halfL - 1), z: clamp2(pos.z, -PITCH.halfW + 1, PITCH.halfW - 1) };
    return;
  }
  m.offside = null;
}
function foul(m, offender, victim) {
  if (!m.live) return;
  m.stats.fouls[offender.team]++;
  m.setAnim(victim, Anim.Fall, 1, 1);
  m.emit({ k: "foul", p: offender.i, v: victim.i });
  m.emit({ k: "whistle", n: 1 });
  const b = m.ball;
  if (b.owner >= 0) {
    b.owner = -1;
    b.held = false;
    b.vx = victim.vx * 0.4;
    b.vz = victim.vz * 0.4;
  }
  b.passTarget = -1;
  const x = clamp2(victim.x, -PITCH.halfL + 0.5, PITCH.halfL - 0.5);
  const z = clamp2(victim.z, -PITCH.halfW + 0.5, PITCH.halfW - 0.5);
  m.outT = 1.3;
  if (m.inOwnArea(offender.team, x, z)) {
    const gx = m.ownGoalX(offender.team);
    m.emit({ k: "penalty", team: victim.team });
    m.pendingRestart = { kind: "penalty", team: victim.team, x: gx - Math.sign(gx) * PENALTY_SPOT, z: 0 };
  } else {
    m.pendingRestart = { kind: "freekick", team: victim.team, x, z };
  }
}

// server/Kicks.ts
function pressure(m, p) {
  let s = 0;
  for (const o of m.players) {
    if (o.team === p.team) continue;
    const d = dist(o.x, o.z, p.x, p.z);
    if (d < 3) s += 1 - d / 3;
  }
  return clamp2(s, 0, 1.5);
}
function isAI(m, p) {
  return !m.isHumanCtrl(p);
}
function kickBall(m, p, sol, kind, power, target = -1) {
  const b = m.ball;
  b.owner = -1;
  b.held = false;
  b.vx = sol.vx;
  b.vy = sol.vy;
  b.vz = sol.vz;
  b.wx = sol.wx;
  b.wy = sol.wy;
  b.wz = sol.wz;
  if (b.y < BALL_R) b.y = BALL_R;
  b.lastTouch = p.i;
  b.lastTeam = p.team;
  b.kickId++;
  b.kickKind = kind;
  b.kickBy = p.i;
  b.passTarget = target;
  b.shotTeam = kind === "shot" ? p.team : -1;
  if (kind === "pass" || kind === "through" || kind === "lob" || kind === "cross" || kind === "throw") b.passTeam = p.team;
  else if (kind !== "header") b.passTeam = -1;
  b.shotCounted = false;
  p.kickCd = kind === "header" ? 0.35 : 0.28;
  p.pending = null;
  const ang = Math.atan2(sol.vz, sol.vx);
  if (kind === "shot") m.setAnim(p, Anim.Kick, 0.45, 0.25);
  else if (kind === "header") m.setAnim(p, Anim.Header, 0.6, 0.4);
  else if (kind === "throw") m.setAnim(p, Anim.Throw, 0.5, 0.3);
  else if (kind !== "tackle" && kind !== "deflect") m.setAnim(p, Anim.Pass, 0.38, 0.14);
  if (kind !== "header") p.rot = wrapAngle(p.rot + wrapAngle(ang - p.rot) * 0.7);
  m.emit({ k: "kick", p: p.i, pw: Math.round(power * 100) / 100, ...kind === "header" ? { h: 1 } : {} });
  if (kind === "pass" || kind === "through" || kind === "lob" || kind === "cross" || kind === "throw") m.stats.passes[p.team]++;
  if (kind === "shot") m.stats.shots[p.team]++;
  onKick(m, p, kind);
  m.controller.onKick(p, kind, target);
}
function applyError(sol, angSigma, speedSigma, rng) {
  const a = rng.gauss() * angSigma;
  const s = 1 + rng.gauss() * speedSigma;
  const c = Math.cos(a);
  const sn = Math.sin(a);
  return { ...sol, vx: (sol.vx * c - sol.vz * sn) * s, vz: (sol.vx * sn + sol.vz * c) * s, vy: sol.vy * s };
}
function bodyPenalty(p, ang) {
  const d = Math.abs(wrapAngle(ang - p.rot));
  return d > 1.9 ? 0.05 : d > 1.2 ? 0.025 : 0;
}
function findPassTarget(m, p, dx, dz, kind, assist) {
  if (assist === "manual") return null;
  let ddx = dx;
  let ddz = dz;
  if (Math.hypot(ddx, ddz) < 0.2) {
    ddx = Math.cos(p.rot);
    ddz = Math.sin(p.rot);
  }
  const dl = Math.hypot(ddx, ddz);
  ddx /= dl;
  ddz /= dl;
  const cone = assist === "asistido" ? 1 : 0.6;
  const [minD, maxD] = kind === "ground" ? [2.5, 45] : kind === "lob" ? [8, 70] : [5, 55];
  let best = null;
  let bestScore = 1e9;
  const bx = m.ball.x;
  const bz = m.ball.z;
  for (const t of m.teamPlayers(p.team)) {
    if (t === p) continue;
    const vx = t.x - bx;
    const vz = t.z - bz;
    const d = Math.hypot(vx, vz);
    if (d < minD || d > maxD) continue;
    const ang = Math.acos(clamp2((vx * ddx + vz * ddz) / d, -1, 1));
    if (ang > cone) continue;
    let lane = 99;
    let open = 99;
    for (const o of m.players) {
      if (o.team === p.team) continue;
      open = Math.min(open, dist(o.x, o.z, t.x, t.z));
      if (kind === "ground") {
        const proj = clamp2(((o.x - bx) * vx + (o.z - bz) * vz) / (d * d), 0, 1);
        lane = Math.min(lane, dist(o.x, o.z, bx + vx * proj, bz + vz * proj));
      }
    }
    const fwd = (t.x - bx) * m.attackDir(p.team);
    let score = ang * 2.6 + d * 0.015 - Math.min(lane, 4) * 0.16 - Math.min(open, 6) * 0.08 - fwd * 6e-3;
    if (t.role === "GK") score += 1.2;
    if (kind === "through" && t.role === "FW") score -= 0.3;
    if (score < bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}
function clampToPitch(x, z) {
  return [clamp2(x, -PITCH.halfL + 1, PITCH.halfL - 1), clamp2(z, -PITCH.halfW + 1, PITCH.halfW - 1)];
}
function doPass(m, p, kindIn, power, dx, dz, assist, forced, fromHands = false, driven = false) {
  const b = m.ball;
  const lofted = kindIn === "lobthrough";
  const kind = lofted ? "through" : kindIn;
  const target = forced !== void 0 ? forced : findPassTarget(m, p, dx, dz, kind, assist);
  const pas = p.attrs.pas;
  const ai = isAI(m, p);
  let tx;
  let tz;
  let dir = Math.atan2(dz, dx);
  if (Math.hypot(dx, dz) < 0.2) dir = p.rot;
  if (target) {
    const d0 = dist(b.x, b.z, target.x, target.z);
    if (kind === "through") {
      let rx = target.vx;
      let rz = target.vz;
      const rs = Math.hypot(rx, rz);
      if (rs > 2) {
        rx /= rs;
        rz /= rs;
      } else {
        rx = m.attackDir(p.team);
        rz = 0;
      }
      const lead = 4 + power * 7 + Math.min(rs, 8) * 0.4;
      [tx, tz] = clampToPitch(target.x + rx * lead, target.z + rz * lead);
    } else {
      const travel = kind === "lob" ? d0 / 16 + 0.6 : d0 / 13;
      [tx, tz] = clampToPitch(target.x + target.vx * travel * 0.85, target.z + target.vz * travel * 0.85);
    }
  } else {
    const len = kind === "ground" ? 7 + power * 26 : kind === "lob" ? 16 + power * 40 : 10 + power * 22;
    [tx, tz] = clampToPitch(b.x + Math.cos(dir) * len, b.z + Math.sin(dir) * len);
  }
  const d = Math.max(1, dist(b.x, b.z, tx, tz));
  const ang = Math.atan2(tz - b.z, tx - b.x);
  const pr = pressure(m, p);
  let angSigma = 8e-3 + (1 - pas / 100) * 0.06 + pr * 0.02 + bodyPenalty(p, ang);
  let speedSigma = 0.02 + (1 - pas / 100) * 0.06;
  if (ai) {
    angSigma *= m.diff.err;
    speedSigma *= m.diff.err;
  }
  let sol;
  let kk = kind === "ground" ? "pass" : kind === "lob" ? "lob" : "through";
  if (lofted) {
    sol = solveLob({ x: b.x, y: Math.max(b.y, BALL_R), z: b.z }, { x: tx, z: tz }, driven ? 17 : 30, 0.4, 0);
    angSigma += 0.015;
    speedSigma += 0.03;
  } else if (kind === "lob") {
    const elev = driven ? 17 : d > 35 ? 30 : 34;
    sol = solveLob({ x: b.x, y: Math.max(b.y, BALL_R), z: b.z }, { x: tx, z: tz }, elev, 0.6, 0);
    angSigma += 0.012;
    speedSigma += 0.03;
    if (assist === "manual" || !target) {
      const s = 0.85 + power * 0.3;
      sol = { ...sol, vx: sol.vx * s, vy: sol.vy * s, vz: sol.vz * s };
    }
  } else {
    let arrive = kind === "through" ? 4 + d * 0.06 : 7.5 + d * 0.1;
    if (assist === "semi") arrive = kind === "through" ? 2.5 + power * 4 : 4.5 + power * 7;
    if (driven) arrive = kind === "through" ? 8 + d * 0.12 : 12 + d * 0.16;
    let v0 = groundPassSpeed(d, arrive);
    if (assist === "manual" || !target) v0 = groundPassSpeed(d * (0.9 + power * 0.25), driven ? 11 : 5);
    v0 = Math.min(v0, (driven ? 15 : 12) + pas * (driven ? 0.2 : 0.17));
    if (driven) {
      angSigma *= 1.2;
      speedSigma *= 1.2;
    }
    if (fromHands) v0 = Math.min(v0, 18);
    sol = { vx: Math.cos(ang) * v0, vy: fromHands ? 1.5 : 0, vz: Math.sin(ang) * v0, wx: 0, wy: 0, wz: 0, t: 0 };
  }
  sol = applyError(sol, angSigma, speedSigma, m.rng);
  if (fromHands && kind !== "lob") kk = "throw";
  if (fromHands) m.setAnim(p, kind === "lob" ? Anim.Kick : Anim.Throw, 0.5, 0.3);
  kickBall(m, p, sol, kk, power, target ? target.i : -1);
}
function doCross(m, p, power, dx, dz, low = false) {
  const b = m.ball;
  const dirA = m.attackDir(p.team);
  const gx = m.oppGoalX(p.team);
  let best = null;
  let bestS = 1e9;
  for (const t of m.teamPlayers(p.team)) {
    if (t === p || t.role === "GK") continue;
    const depth = (gx - t.x) * dirA;
    if (depth < 0 || depth > 18 || Math.abs(t.z) > 16) continue;
    let open = 99;
    for (const o of m.players) if (o.team !== p.team) open = Math.min(open, dist(o.x, o.z, t.x, t.z));
    const s = Math.abs(depth - 8) * 0.2 + Math.abs(t.z) * 0.08 - Math.min(open, 5) * 0.3;
    if (s < bestS) {
      bestS = s;
      best = t;
    }
  }
  const sideZ = Math.sign(b.z) || 1;
  let tz = -sideZ * 2.5;
  if (Math.abs(dz) > 0.4) tz = Math.sign(dz) === sideZ ? sideZ * 2 : -sideZ * 4;
  let tx = gx - dirA * (7 + power * 4);
  if (best) {
    tx = best.x + best.vx * 0.5;
    tz = best.z + best.vz * 0.5;
  }
  const from = { x: b.x, y: Math.max(b.y, BALL_R), z: b.z };
  const vzSign = Math.sign(tz - b.z) || 1;
  const spin = 9 * vzSign * dirA;
  let sol = solveLob(from, { x: tx, z: tz }, low ? 12 : 21, 1.4, spin);
  sol = applyError(sol, 0.02 + (1 - p.attrs.pas / 100) * 0.05 + pressure(m, p) * 0.02, 0.04 + (1 - p.attrs.pas / 100) * 0.05, m.rng);
  kickBall(m, p, sol, "cross", power, best ? best.i : -1);
}
function doShot(m, p, power, dx, dz, finesse, assist, header = false, volley = false, powerShot = false) {
  const b = m.ball;
  const dirA = m.attackDir(p.team);
  const gx = m.oppGoalX(p.team);
  const from = { x: b.x, y: Math.max(b.y, BALL_R), z: b.z };
  const distGoal = Math.hypot(gx - b.x, b.z);
  const toGoal = Math.atan2(-b.z, gx - b.x);
  let stickAng = Math.hypot(dx, dz) > 0.3 ? Math.atan2(dz, dx) : toGoal;
  let aimZ;
  const edge = GOAL.halfW - 0.45;
  if (assist === "manual") {
    const t = (gx - b.x) / (Math.cos(stickAng) || 1e-3);
    aimZ = Math.cos(stickAng) * dirA > 0.05 ? b.z + Math.sin(stickAng) * t : b.z + Math.sign(Math.sin(stickAng)) * 30;
  } else {
    const rel = wrapAngle(stickAng - toGoal);
    if (Math.hypot(dx, dz) < 0.3 || Math.abs(rel) < 0.08) {
      aimZ = Math.abs(b.z) > 3 ? -Math.sign(b.z) * edge : (m.rng.chance(0.5) ? 1 : -1) * edge;
    } else if (assist === "asistido") {
      aimZ = Math.sign(rel) * Math.sign(Math.cos(toGoal)) * edge;
    } else {
      aimZ = clamp2(Math.tan(rel) * distGoal * Math.sign(Math.cos(toGoal)), -GOAL.halfW - 1, GOAL.halfW + 1);
    }
  }
  const sho = p.attrs.sho;
  let speed2;
  let ty;
  if (header) {
    speed2 = 10 + power * 5 + p.attrs.phy * 0.03;
    ty = 0.4 + m.rng.float() * 1.2;
  } else if (finesse) {
    speed2 = 15 + power * 8 + sho * 0.035;
    ty = 0.9 + power * 0.7;
  } else {
    speed2 = 15 + power * (9 + sho * 0.11);
    ty = 0.3 + power * 1.05;
  }
  if (volley) speed2 += 2;
  if (powerShot) {
    speed2 += 5 + p.attrs.phy * 0.02;
    ty = 0.3 + power * 0.65;
  }
  speed2 = Math.min(speed2, powerShot ? 37 : 34);
  const pr = pressure(m, p);
  let angSigma = 6e-3 + (1 - sho / 100) * 0.06 + pr * 0.022 + Math.max(0, power - 0.85) * 0.12 + bodyPenalty(p, toGoal);
  if (volley) angSigma += 0.025;
  if (header) angSigma += 0.02;
  if (finesse) angSigma *= 0.75;
  if (powerShot) angSigma *= 1.3;
  if (isAI(m, p)) angSigma *= m.diff.err;
  let ySigma = 0.18 + Math.max(0, power - 0.78) * 2.2 + (volley ? 0.45 : 0);
  const zErr = m.rng.gauss() * angSigma * distGoal;
  const yErr = Math.abs(m.rng.gauss()) * ySigma * (power > 0.8 ? 1 : 0.5) * (m.rng.chance(0.8) ? 1 : -0.6);
  const target = { x: gx + dirA * 0.3, y: clamp2(ty + yErr, 0.12, 6), z: aimZ + zErr };
  const spin = finesse ? 11 * Math.sign(aimZ || 1) * dirA : (m.rng.float() - 0.5) * 3;
  const sol = solveShot(from, target, speed2, spin);
  kickBall(m, p, sol, header ? "header" : "shot", power);
  if (header) {
    m.ball.kickKind = "shot";
    m.ball.shotTeam = p.team;
    m.stats.shots[p.team]++;
  }
}
function doChip(m, p, power, dx, dz, assist) {
  const b = m.ball;
  const gx = m.oppGoalX(p.team);
  const toGoal = Math.atan2(-b.z, gx - b.x);
  let aimZ = 0;
  if (Math.hypot(dx, dz) > 0.3) {
    const rel = wrapAngle(Math.atan2(dz, dx) - toGoal);
    aimZ = clamp2(Math.sin(rel) * 6 * Math.sign(Math.cos(toGoal)), -2.6, 2.6);
  }
  const distGoal = Math.hypot(gx - b.x, b.z);
  const err = (0.02 + (1 - p.attrs.sho / 100) * 0.05 + pressure(m, p) * 0.02) * (assist === "manual" ? 1.2 : 1);
  const tz = aimZ + m.rng.gauss() * err * distGoal;
  const elev = clamp2(32 + distGoal * 0.6 + power * 6, 34, 55);
  let sol = solveLob({ x: b.x, y: Math.max(b.y, BALL_R), z: b.z }, { x: gx, z: tz }, elev, 1.2 + (power - 0.5) * 1.4, 0);
  sol = applyError(sol, 4e-3, 0.03 + Math.max(0, power - 0.7) * 0.15, m.rng);
  kickBall(m, p, sol, "shot", power);
  m.emit({ k: "skill", p: p.i, name: "Vaselina" });
}
function doClear(m, p, dx, dz, header = false) {
  const b = m.ball;
  const dirA = m.attackDir(p.team);
  let ang = Math.hypot(dx, dz) > 0.3 ? Math.atan2(dz, dx) : Math.atan2(Math.sign(b.z || 1) * 0.6, dirA);
  if (Math.cos(ang) * dirA < 0.2) ang = Math.atan2(Math.sign(Math.sin(ang) || b.z || 1) * 0.8, dirA * 0.6);
  const len = header ? 14 + m.rng.float() * 8 : 35 + m.rng.float() * 15;
  const [tx, tz] = clampToPitch(b.x + Math.cos(ang) * len, b.z + Math.sin(ang) * len);
  let sol = header ? solveLob({ x: b.x, y: b.y, z: b.z }, { x: tx, z: tz }, 25, 0.5, 0) : solveLob({ x: b.x, y: Math.max(b.y, BALL_R), z: b.z }, { x: tx, z: tz }, 38, 0.5, 0);
  sol = applyError(sol, 0.12, 0.08, m.rng);
  kickBall(m, p, sol, header ? "header" : "clear", 1);
}
function executeButton(m, p, btn, power, dx, dz, finesse, _oneTouch, header = false, l1 = false) {
  if (m.phase === "restart" && m.restart && m.restart.taker === p.i) {
    takeRestart(m, p, btn, power, dx, dz, finesse, l1);
    return;
  }
  if (m.phase !== "play") return;
  const b = m.ball;
  const prefs = m.humans[p.team].prefs;
  const isHuman = m.isHumanCtrl(p);
  const passAssist = isHuman ? prefs.pass : "asistido";
  const shotAssist = isHuman ? prefs.shot : "asistido";
  const inAir = b.y > 0.95;
  const volley = !inAir && b.y > 0.35;
  const isHeader = header || inAir;
  if (b.held && b.owner === p.i) {
    if (btn === "circle" || btn === "triangle") doPass(m, p, "lob", Math.max(power, 0.7), dx, dz, passAssist, void 0, true);
    else doPass(m, p, "ground", power, dx, dz, passAssist, void 0, true);
    return;
  }
  const dirA = m.attackDir(p.team);
  const attThird = b.x * dirA > PITCH.halfL - 32;
  const crossZone = attThird && Math.abs(b.z) > 12.5;
  const ownArea = m.inOwnArea(p.team, b.x, b.z, 2);
  const r1 = finesse;
  switch (btn) {
    case "square":
      if (isHeader) doShot(m, p, power, dx, dz, false, shotAssist, true);
      else if (l1 && r1) doShot(m, p, power, dx, dz, false, shotAssist, false, volley, true);
      else if (l1) doChip(m, p, power, dx, dz, shotAssist);
      else doShot(m, p, power, dx, dz, r1, shotAssist, false, volley);
      break;
    case "cross":
      if (isHeader) {
        if (ownArea) doClear(m, p, dx, dz, true);
        else doHeaderPass(m, p, dx, dz, passAssist);
      } else doPass(m, p, "ground", power, dx, dz, passAssist, void 0, false, r1);
      break;
    case "triangle":
      if (isHeader) doHeaderPass(m, p, dx, dz, passAssist);
      else if (l1) doPass(m, p, "lobthrough", power, dx, dz, passAssist, void 0, false, r1);
      else doPass(m, p, "through", power, dx, dz, passAssist, void 0, false, r1);
      break;
    case "circle":
      if (ownArea || isHeader && (b.x - m.ownGoalX(p.team)) * dirA < 30) doClear(m, p, dx, dz, isHeader);
      else if (isHeader) doHeaderPass(m, p, dx, dz, passAssist);
      else if (crossZone || l1 && b.x * dirA > 0) doCross(m, p, power, dx, dz, r1);
      else doPass(m, p, "lob", power, dx, dz, passAssist, void 0, false, r1);
      break;
  }
}
function doHeaderPass(m, p, dx, dz, assist) {
  const t = findPassTarget(m, p, dx, dz, "lob", assist === "manual" ? "semi" : assist) ?? findPassTarget(m, p, dx, dz, "ground", "asistido");
  const b = m.ball;
  let tx;
  let tz;
  if (t) {
    tx = t.x;
    tz = t.z;
  } else {
    const a = Math.hypot(dx, dz) > 0.3 ? Math.atan2(dz, dx) : p.rot;
    tx = b.x + Math.cos(a) * 12;
    tz = b.z + Math.sin(a) * 12;
  }
  const dd = dist(b.x, b.z, tx, tz);
  let sol = dd > 14 ? solveLob({ x: b.x, y: b.y, z: b.z }, { x: tx, z: tz }, 12, 0.2, 0) : solveShot({ x: b.x, y: b.y, z: b.z }, { x: tx, y: 0.15, z: tz }, clamp2(5 + dd * 0.45, 6, 13), 0);
  sol = applyError(sol, 0.06, 0.08, m.rng);
  kickBall(m, p, sol, "header", 0.5, t ? t.i : -1);
}
function looseBall(m, owner, by, speed2) {
  const b = m.ball;
  let ang;
  if (by) ang = Math.atan2(owner.z - by.z, owner.x - by.x) + m.rng.range(-0.8, 0.8);
  else ang = owner.rot + m.rng.range(-1, 1);
  b.owner = -1;
  b.held = false;
  b.vx = Math.cos(ang) * speed2 + owner.vx * 0.3;
  b.vz = Math.sin(ang) * speed2 + owner.vz * 0.3;
  b.vy = 0.8;
  b.lastTouch = by ? by.i : owner.i;
  b.lastTeam = by ? by.team : owner.team;
  b.kickKind = "deflect";
  b.passTarget = -1;
  owner.kickCd = 0.45;
  if (by) by.kickCd = 0.08;
}
function attemptTackle(m, p) {
  if (p.tackleCd > 0 || p.lock > 0 || m.phase !== "play") return;
  m.setAnim(p, Anim.Tackle, 0.45, 0.3);
  p.tackleCd = 0.75;
  const b = m.ball;
  const carrier = b.owner >= 0 ? m.players[b.owner] : null;
  const d = dist(p.x, p.z, b.x, b.z);
  const toBall = Math.atan2(b.z - p.z, b.x - p.x);
  if (Math.abs(wrapAngle(toBall - p.rot)) > 1.5 && d > 0.6) {
    m.emit({ k: "tackle", p: p.i, ok: 0 });
    return;
  }
  if (carrier && carrier.team !== p.team && !b.held && d < 1.7) {
    const behind = Math.abs(wrapAngle(Math.atan2(p.z - carrier.z, p.x - carrier.x) - carrier.rot)) > 2.3;
    const aiBonus = m.isHumanCtrl(p) ? 0 : m.diff.tackle;
    const succ = clamp2(
      0.5 + (p.attrs.def - carrier.attrs.dri) * 0.013 + (carrier.mode === 3 ? -0.18 : 0) + aiBonus - (d > 1.3 ? 0.15 : 0) - (carrier.spinT > 0 ? 0.45 : 0) - (p.unbalT > 0 ? 0.3 : 0),
      0.05,
      0.9
    );
    if (behind && m.rng.chance(0.5)) {
      foul(m, p, carrier);
      return;
    }
    if (m.rng.chance(succ)) {
      m.stats.tackles[p.team]++;
      m.emit({ k: "tackle", p: p.i, ok: 1 });
      onTouch(m, p);
      if (m.phase !== "play") return;
      if (m.rng.chance(0.55)) {
        b.owner = -1;
        m.gainPossession(p, false);
      } else looseBall(m, carrier, p, 3.5 + m.rng.float() * 2);
      if (m.rng.chance(0.3)) m.setAnim(carrier, Anim.Stumble, 0.5, 0.35);
    } else {
      m.emit({ k: "tackle", p: p.i, ok: 0 });
      m.setAnim(p, Anim.Stumble, 0.55, 0.45);
      if (m.rng.chance(0.1)) foul(m, p, carrier);
    }
  } else if (b.owner < 0 && d < 1.5 && b.y < 0.7) {
    onTouch(m, p);
    if (m.phase !== "play") return;
    const s = 6 + m.rng.float() * 2;
    kickBall(m, p, { vx: Math.cos(p.rot) * s, vy: 0.5, vz: Math.sin(p.rot) * s, wx: 0, wy: 0, wz: 0, t: 0 }, "tackle", 0.3);
  } else {
    m.emit({ k: "tackle", p: p.i, ok: 0 });
  }
}
function startSlide(m, p, dx, dz) {
  if (p.tackleCd > 0 || p.lock > 0 || m.phase !== "play") return;
  let a = p.rot;
  if (Math.hypot(dx, dz) > 0.3) a = Math.atan2(dz, dx);
  p.rot = a;
  p.slideX = Math.cos(a);
  p.slideZ = Math.sin(a);
  p.slideDone = false;
  m.setAnim(p, Anim.Slide, 0.95, 0.9);
  p.tackleCd = 1.3;
}
function checkSlides(m) {
  const b = m.ball;
  for (const p of m.players) {
    if (p.anim !== Anim.Slide || p.slideDone || p.animT > 0.65) continue;
    const fx = p.x + p.slideX * 0.85;
    const fz = p.z + p.slideZ * 0.85;
    const carrier = b.owner >= 0 ? m.players[b.owner] : null;
    if (b.y < 0.55 && dist(fx, fz, b.x, b.z) < 0.85 && !(carrier && carrier.team === p.team) && !b.held) {
      if (carrier && carrier.spinT > 0 && m.rng.chance(0.6)) {
        p.slideDone = true;
        continue;
      }
      p.slideDone = true;
      m.stats.tackles[p.team]++;
      m.emit({ k: "tackle", p: p.i, ok: 1 });
      onTouch(m, p);
      if (m.phase !== "play") return;
      const s = 6 + m.rng.float() * 2;
      const prevOwner = carrier;
      b.owner = -1;
      b.held = false;
      b.vx = p.slideX * s + m.rng.range(-1.5, 1.5);
      b.vz = p.slideZ * s + m.rng.range(-1.5, 1.5);
      b.vy = 0.6;
      b.lastTouch = p.i;
      b.lastTeam = p.team;
      b.kickKind = "tackle";
      b.passTarget = -1;
      if (prevOwner) {
        prevOwner.kickCd = 0.4;
        if (m.rng.chance(0.35)) m.setAnim(prevOwner, Anim.Fall, 0.9, 0.9);
      }
      continue;
    }
    for (const o of m.players) {
      if (o.team === p.team || o.anim === Anim.Fall) continue;
      if (dist(fx, fz, o.x, o.z) < 0.7 || dist(p.x, p.z, o.x, o.z) < 0.6) {
        p.slideDone = true;
        foul(m, p, o);
        return;
      }
    }
  }
}
function unbalance(m, p, radius, t) {
  for (const o of m.players) {
    if (o.team === p.team) continue;
    if (dist(o.x, o.z, p.x, p.z) < radius) o.unbalT = Math.max(o.unbalT, t * (1.15 - o.attrs.def / 200) * (0.6 + p.attrs.dri / 250));
  }
}
function knock(m, p, a, s, burst, vy = 0) {
  const b = m.ball;
  b.owner = -1;
  b.vx = Math.cos(a) * s + p.vx * 0.4;
  b.vz = Math.sin(a) * s + p.vz * 0.4;
  b.vy = vy;
  if (vy > 0) b.y = Math.max(b.y, 0.4);
  b.lastTouch = p.i;
  b.lastTeam = p.team;
  b.kickKind = "touch";
  b.passTarget = -1;
  p.kickCd = vy > 0 ? 0.35 : 0.14;
  p.vx += Math.cos(a) * burst;
  p.vz += Math.sin(a) * burst;
}
function skillMove(m, p, kind, dx, dz, px, pz) {
  const b = m.ball;
  if (b.owner !== p.i || b.held || p.lock > 0) return;
  const a = Math.atan2(dz, dx);
  const rel = (x, z) => wrapAngle(Math.atan2(z, x) - p.rot);
  const q = p.attrs.dri / 100;
  const say = (name) => m.emit({ k: "skill", p: p.i, name });
  if (kind === "roulette") {
    m.setAnim(p, Anim.Spin, 0.6, 0.6);
    p.spinT = 0.5 + q * 0.25;
    const s = 2.4 + q * 1.8;
    p.rot = a;
    p.vx = Math.cos(a) * s;
    p.vz = Math.sin(a) * s;
    unbalance(m, p, 2.6, 0.5);
    say("Ruleta");
    return;
  }
  if (kind === "stepover") {
    m.setAnim(p, Anim.StepOver, 0.55, 0.45);
    const side = Math.sign(rel(dx, dz)) || 1;
    const sp = Math.hypot(p.vx, p.vz) * 0.5;
    const la = p.rot + side * Math.PI * 0.5;
    p.vx = Math.cos(p.rot) * sp + Math.cos(la) * 1.4;
    p.vz = Math.sin(p.rot) * sp + Math.sin(la) * 1.4;
    unbalance(m, p, 4, 0.75);
    say("Bicicleta");
    return;
  }
  if (kind === "roll") {
    const side = rel(dx, dz) > 0 ? 1 : -1;
    const la = p.rot + side * Math.PI * 0.5;
    m.setAnim(p, Anim.Roll, 0.5, 0.45);
    const s = 2.2 + q * 1.2;
    p.vx = Math.cos(la) * s;
    p.vz = Math.sin(la) * s;
    unbalance(m, p, 2.5, 0.35);
    say("Pisada");
    return;
  }
  if (px !== void 0 && pz !== void 0) {
    const r0 = rel(px, pz);
    const r1 = rel(dx, dz);
    if (Math.abs(r0) > 2.2 && Math.abs(r1) < 0.9) {
      m.setAnim(p, Anim.Rainbow, 0.5, 0.25);
      knock(m, p, p.rot, 5 + q * 2, 0.8, 5.2);
      unbalance(m, p, 3, 0.55);
      say("Sombrero");
      return;
    }
    if (Math.abs(r0) > 0.5 && Math.abs(r0) < 2.6 && Math.abs(r1) > 0.5 && Math.abs(r1) < 2.6 && Math.sign(r0) !== Math.sign(r1)) {
      m.setAnim(p, Anim.Skill, 0.4, 0.1);
      knock(m, p, a, 4.6 + q * 2.2, 2.2);
      unbalance(m, p, 3.5, 0.65);
      say("El\xE1stica");
      return;
    }
  }
  const r = Math.abs(rel(dx, dz));
  m.setAnim(p, Anim.Skill, 0.38, 0.1);
  if (r > 2.4) {
    p.rot = wrapAngle(p.rot + Math.PI);
    p.vx *= 0.1;
    p.vz *= 0.1;
    say("Arrastre");
    return;
  }
  knock(m, p, a, 4 + p.attrs.dri * 0.025, 1.6);
  if (r < 0.6) say("Toque largo");
  else {
    unbalance(m, p, 2.2, 0.3);
    say("Regate lateral");
  }
}
function feint(m, p, dx, dz, name) {
  if (m.ball.owner !== p.i || p.lock > 0) return;
  let a;
  if (Math.hypot(dx, dz) > 0.3) a = Math.atan2(dz, dx);
  else {
    const opp = m.nearestOpponent(p);
    const away = opp ? Math.sign(wrapAngle(Math.atan2(p.z - opp.z, p.x - opp.x) - p.rot)) || 1 : 1;
    a = p.rot + away * 1.2;
  }
  m.setAnim(p, Anim.Kick, 0.3, 0.12);
  p.rot = a;
  const s = Math.max(2.5, Math.hypot(p.vx, p.vz) * 0.6);
  p.vx = Math.cos(a) * s;
  p.vz = Math.sin(a) * s;
  unbalance(m, p, 3.2, 0.6);
  m.emit({ k: "skill", p: p.i, name });
}
function takeRestart(m, p, btn, power, dx, dz, finesse, l1 = false) {
  const r = m.restart;
  if (!r || r.taker !== p.i) return;
  if (r.t < 0.7) return;
  const b = m.ball;
  b.owner = -1;
  b.held = false;
  m.phase = "play";
  m.phaseT = 0;
  const kind = r.kind;
  m.restart = null;
  for (const pl of m.players) pl.lock = 0;
  const human = m.isHumanCtrl(p);
  const prefs = m.humans[p.team].prefs;
  const passAssist = human ? prefs.pass === "manual" ? "semi" : prefs.pass : "asistido";
  switch (kind) {
    case "kickoff": {
      const mates = m.teamPlayers(p.team).filter((t2) => t2 !== p && t2.role !== "GK");
      mates.sort((a, c) => dist(a.x, a.z, b.x, b.z) - dist(c.x, c.z, b.x, b.z));
      const t = btn === "cross" || !human ? findPassTarget(m, p, dx, dz, "ground", "asistido") ?? mates[0] : null;
      if (btn === "square" && human) doShot(m, p, power, dx, dz, false, "semi");
      else if (btn === "circle" && human) doPass(m, p, "lob", power, dx, dz, passAssist);
      else doPass(m, p, "ground", 0.4, dx, dz, "asistido", t ?? mates[0]);
      break;
    }
    case "throwin": {
      b.y = 2.1;
      const target = findPassTarget(m, p, dx, dz, "lob", "asistido") ?? findPassTarget(m, p, dx, dz, "ground", "asistido");
      const ang = Math.hypot(dx, dz) > 0.3 ? Math.atan2(dz, dx) : p.rot;
      const len = btn === "circle" ? 18 + power * 12 : 9 + power * 6;
      let tx = b.x + Math.cos(ang) * len;
      let tz = b.z + Math.sin(ang) * len;
      if (target && dist(target.x, target.z, b.x, b.z) < (btn === "circle" ? 32 : 22)) {
        tx = target.x + target.vx * 0.4;
        tz = target.z + target.vz * 0.4;
      }
      [tx, tz] = clampToPitch(tx, tz);
      let sol = solveLob({ x: b.x, y: 2.1, z: b.z }, { x: tx, z: tz }, 18, 0.6, 0);
      sol = applyError(sol, 0.04, 0.05, m.rng);
      kickBall(m, p, sol, "throw", power, target ? target.i : -1);
      break;
    }
    case "corner":
      if (btn === "cross" || btn === "triangle") doPass(m, p, "ground", 0.4, dx, dz, "asistido");
      else doCross(m, p, Math.max(0.6, power), dx, dz, btn === "square");
      break;
    case "goalkick":
      if (btn === "cross") doPass(m, p, "ground", power, dx, dz, "asistido");
      else doPass(m, p, "lob", Math.max(0.75, power), dx, dz, "asistido");
      break;
    case "freekick": {
      const dGoal = Math.hypot(m.oppGoalX(p.team) - b.x, b.z);
      if (btn === "square" && dGoal < 38) {
        if (l1 && finesse) doShot(m, p, power, dx, dz, false, human ? prefs.shot === "manual" ? "manual" : "semi" : "asistido", false, false, true);
        else doShot(m, p, power, dx, dz, true, human ? prefs.shot === "manual" ? "manual" : "semi" : "asistido");
      } else if (btn === "circle") {
        const attThird = b.x * m.attackDir(p.team) > 15;
        if (attThird) doCross(m, p, Math.max(power, 0.6), dx, dz);
        else doPass(m, p, "lob", power, dx, dz, passAssist);
      } else if (btn === "triangle") doPass(m, p, "through", power, dx, dz, passAssist);
      else doPass(m, p, "ground", power, dx, dz, passAssist);
      break;
    }
    case "penalty":
      if (l1 && !finesse) doChip(m, p, Math.max(0.35, power), dx, dz, "semi");
      else doShot(m, p, Math.max(0.35, power), dx, dz, finesse, human ? "semi" : "asistido", false, false, l1 && finesse);
      m.ai.penaltyDive();
      break;
  }
  if (kind === "throwin" || kind === "corner" || kind === "goalkick") m.offside = null;
}

// server/PlayerController.ts
var KICK_BTNS = /* @__PURE__ */ new Set(["cross", "circle", "square", "triangle"]);
var ATTACK_MAP = { cross: "cross", circle: "square", square: "circle", triangle: "triangle" };
var num = (v, d = 0) => typeof v === "number" && Number.isFinite(v) ? v : d;
var PlayerController = class {
  constructor(m) {
    this.m = m;
  }
  m;
  switchOrder = [[], []];
  lastL1 = [-99, -99];
  // ---------- Entrada ----------
  onInputs(team, seqStart, arr) {
    const h = this.m.humans[team];
    if (!Array.isArray(arr) || arr.length % 3 !== 0 || arr.length > 180) return;
    let seq = num(seqStart, 0);
    const lastQueued = h.queue.length ? h.queue[h.queue.length - 1][3] : h.ack;
    for (let i = 0; i < arr.length; i += 3, seq++) {
      if (seq <= lastQueued) continue;
      let mx = clamp2(num(arr[i]), -1, 1);
      let mz = clamp2(num(arr[i + 1]), -1, 1);
      const l = Math.hypot(mx, mz);
      if (l > 1) {
        mx /= l;
        mz /= l;
      }
      h.queue.push([mx, mz, num(arr[i + 2]) | 0, seq]);
    }
  }
  consumeInputs() {
    for (const team of [0, 1]) {
      const h = this.m.humans[team];
      if (!h.present) continue;
      if (h.queue.length > 8) h.queue.splice(0, h.queue.length - 3);
      const f = h.queue.shift();
      if (f) {
        h.cur = [f[0], f[1], f[2]];
        h.ack = f[3];
      }
      if (Math.hypot(h.cur[0], h.cur[1]) > 0.2) h.idleT = 0;
      else h.idleT += 1 / 60;
    }
  }
  onAction(team, b, e, power, x, z, extra = {}) {
    const m = this.m;
    const h = m.humans[team];
    if (!h.present) return;
    if (!BUTTONS.includes(b) && b !== "rs") return;
    const pw = clamp2(num(power, 0.5), 0, 1);
    let dx = clamp2(num(x), -1, 1);
    let dz = clamp2(num(z), -1, 1);
    if (b === "options" && e === "d") {
      if (m.phase === "paused") m.resume();
      else m.requestPause(team);
      return;
    }
    if (m.phase === "paused" || m.over) return;
    if (e === "d") {
      if (b === "up" || b === "down") {
        m.mentality[team] = clamp2(m.mentality[team] + (b === "up" ? 1 : -1), -2, 2);
        const names = ["Ultradefensiva", "Defensiva", "Equilibrada", "Ofensiva", "Ataque total"];
        m.emit({ k: "tactic", team, txt: `Mentalidad: ${names[m.mentality[team] + 2]}` });
        return;
      }
      if (b === "left") {
        m.highPress[team] = !m.highPress[team];
        m.emit({ k: "tactic", team, txt: m.highPress[team] ? "Presi\xF3n alta: ACTIVADA" : "Presi\xF3n alta: DESACTIVADA" });
        return;
      }
      if (b === "right") {
        m.mentality[team] = 0;
        m.highPress[team] = false;
        m.emit({ k: "tactic", team, txt: "T\xE1ctica: Equilibrada" });
        return;
      }
    }
    const ctrl = h.ctrl >= 0 ? m.players[h.ctrl] : null;
    if (!ctrl) return;
    const ball = m.ball;
    if (b === "l1" && e === "d") {
      if (m.phase === "play") this.manualSwitch(team);
      return;
    }
    if (b === "rs" && e === "d") {
      const l = Math.hypot(dx, dz);
      if (l < 0.3) return;
      dx /= l;
      dz /= l;
      const kind = typeof extra.k === "string" && ["flick", "roll", "stepover", "roulette"].includes(extra.k) ? extra.k : "flick";
      const px = num(extra.x2, NaN);
      const pz = num(extra.z2, NaN);
      if (ball.owner === ctrl.i) skillMove(m, ctrl, kind, dx, dz, Number.isFinite(px) ? clamp2(px, -1, 1) : void 0, Number.isFinite(pz) ? clamp2(pz, -1, 1) : void 0);
      else if (m.phase === "play" && kind === "flick") this.directionalSwitch(team, dx, dz);
      return;
    }
    if (!KICK_BTNS.has(b)) return;
    const btn = b;
    const isTaker = m.phase === "restart" && m.restart?.taker === ctrl.i;
    if (e === "d") {
      if (btn === "cross" && ball.owner === ctrl.i && m.live && (h.pressCtx.circle === "atk" || h.pressCtx.square === "atk")) {
        const fake = h.pressCtx.circle === "atk" ? "Amago de tiro" : "Amago de pase";
        h.pressCtx.circle = h.pressCtx.circle === "atk" ? "cancel" : h.pressCtx.circle;
        h.pressCtx.square = h.pressCtx.square === "atk" ? "cancel" : h.pressCtx.square;
        h.pressCtx.cross = "cancel";
        feint(m, ctrl, h.cur[0], h.cur[1], fake);
        return;
      }
      const atk = isTaker || ball.owner === ctrl.i || this.attackContext(ctrl);
      h.pressCtx[btn] = atk ? "atk" : "def";
      if (!atk && m.live) {
        if (btn === "circle") attemptTackle(m, ctrl);
        else if (btn === "square") startSlide(m, ctrl, h.cur[0], h.cur[1]);
      }
      return;
    }
    const ctx = h.pressCtx[btn];
    delete h.pressCtx[btn];
    if (ctx !== "atk") return;
    const finesse = (h.cur[2] & IN_PRESS) !== 0;
    const l1 = (h.cur[2] & IN_L1) !== 0;
    if (Math.hypot(dx, dz) < 0.2) {
      dx = h.cur[0];
      dz = h.cur[1];
    }
    const action = ATTACK_MAP[btn];
    if (isTaker) {
      executeButton(m, ctrl, action, pw, dx, dz, finesse, false, false, l1);
      return;
    }
    if (!m.live) return;
    if (ball.owner === ctrl.i) {
      executeButton(m, ctrl, action, pw, dx, dz, finesse, false, false, l1);
    } else if (ball.owner < 0 && dist(ctrl.x, ctrl.z, ball.x, ball.z) < 7) {
      ctrl.pending = { btn: action, power: pw, dx, dz, finesse, l1, ttl: 1 };
    }
  }
  attackContext(p) {
    const m = this.m;
    const b = m.ball;
    if (b.owner >= 0) return m.players[b.owner].team === p.team;
    if (b.passTarget >= 0 && m.players[b.passTarget].team === p.team) return true;
    const d = dist(p.x, p.z, b.x, b.z);
    return d < 3.5 || b.lastTeam === p.team && d < 8;
  }
  // ---------- Actualización por tick ----------
  update(dt) {
    const m = this.m;
    for (const team of [0, 1]) {
      const h = m.humans[team];
      if (!h.present || !h.connected) {
        m.teamPress[team] = false;
        m.gkRush[team] = false;
        continue;
      }
      if (h.ctrl < 0 || m.players[h.ctrl].team !== team) this.setCtrl(team, this.nearestToBall(team, -1, false).i, false);
      const ctrl = m.players[h.ctrl];
      const f = h.cur[2];
      const b = m.ball;
      const oppHas = b.owner >= 0 && m.players[b.owner].team !== team;
      m.teamPress[team] = (f & IN_PRESS) !== 0 && oppHas;
      m.gkRush[team] = (f & IN_GKRUSH) !== 0 && b.owner < 0 ? true : (f & IN_GKRUSH) !== 0 && oppHas;
      if (ctrl.pending) {
        ctrl.pending.ttl -= dt;
        if (ctrl.pending.ttl <= 0) ctrl.pending = null;
      }
      if (!m.live) continue;
      if (b.owner >= 0) {
        const o = m.players[b.owner];
        if (o.team === team) {
          if (o.i !== h.ctrl) this.setCtrl(team, o.i, true);
        } else if (h.prefs.autoSwitch) {
          const d = dist(ctrl.x, ctrl.z, b.x, b.z);
          if (d > 24 && h.idleT > 0.3) h.farT += dt;
          else h.farT = 0;
          if (h.farT > 0.7) {
            h.farT = 0;
            const n = this.nearestToBall(team, -1, false);
            if (n.i !== h.ctrl) this.setCtrl(team, n.i, true);
          }
        }
      } else {
        h.farT = 0;
        if (b.passTarget >= 0 && m.players[b.passTarget].team === team) {
          if (b.passTarget !== h.ctrl && h.prefs.autoSwitch) this.setCtrl(team, b.passTarget, true);
        } else if (h.prefs.autoSwitch && b.lastTeam !== team) {
          const it = m.ai.interceptTime;
          let best = -1;
          let bt = 1e9;
          for (const p of m.teamPlayers(team)) {
            if (p.role === "GK" && !m.inOwnArea(team, b.x, b.z, 4)) continue;
            if (it[p.i] < bt) {
              bt = it[p.i];
              best = p.i;
            }
          }
          const sinceSwitch = (m.tick - h.lastSwitchT) / 60;
          if (best >= 0 && best !== h.ctrl && it[h.ctrl] - bt > 0.55 && sinceSwitch > 0.9 && h.idleT > 0.15) {
            this.setCtrl(team, best, true);
          }
        }
      }
    }
  }
  desired(p) {
    const m = this.m;
    const h = m.humans[p.team];
    const [mx, mz, f] = h.cur;
    let mag = Math.min(1, Math.hypot(mx, mz));
    let dx = mag > 0.01 ? mx / mag : 0;
    let dz = mag > 0.01 ? mz / mag : 0;
    let sprint = (f & IN_SPRINT) !== 0;
    const b = m.ball;
    const owner = b.owner === p.i;
    let mode = owner ? (f & IN_SHIELD) !== 0 ? MODE_SHIELD : MODE_DRIBBLE : MODE_NORMAL;
    let faceX;
    let faceZ;
    if (!owner) {
      const carrier = b.owner >= 0 && m.players[b.owner].team !== p.team ? m.players[b.owner] : null;
      if ((f & IN_CONTAIN) !== 0) {
        if (carrier) {
          const gx = m.ownGoalX(p.team);
          const gl = dist(gx, 0, carrier.x, carrier.z) || 1;
          const tx = carrier.x + (gx - carrier.x) / gl * 1.7;
          const tz = carrier.z + (0 - carrier.z) / gl * 1.7;
          const d = dist(p.x, p.z, tx, tz);
          let ax = (tx - p.x) / (d || 1);
          let az = (tz - p.z) / (d || 1);
          ax = ax * 0.85 + dx * mag * 0.35;
          az = az * 0.85 + dz * mag * 0.35;
          const al = Math.hypot(ax, az) || 1;
          dx = ax / al;
          dz = az / al;
          mag = d < 0.3 ? 0 : clamp2(d / 2, 0.45, 1);
          sprint = d > 6;
          if (d < 4) {
            mode = MODE_JOCKEY;
            faceX = carrier.x;
            faceZ = carrier.z;
          }
        } else if (b.owner < 0) {
          const d = dist(p.x, p.z, b.x, b.z);
          dx = (b.x - p.x) / (d || 1);
          dz = (b.z - p.z) / (d || 1);
          mag = 1;
        }
      } else if ((f & IN_SHIELD) !== 0 && carrier) {
        mode = MODE_JOCKEY;
        faceX = carrier.x;
        faceZ = carrier.z;
      }
    }
    return { dx, dz, mag, sprint, mode, faceX, faceZ };
  }
  aimTaker(p) {
    const m = this.m;
    if (!m.isHumanCtrl(p)) return;
    const [mx, mz] = m.humans[p.team].cur;
    if (Math.hypot(mx, mz) < 0.35) return;
    let a = Math.atan2(mz, mx);
    if (m.restart?.kind === "throwin") {
      const inward = -Math.sign(p.z);
      if (Math.sin(a) * inward < 0.1) a = Math.atan2(inward * 0.2, Math.cos(a) || 1);
    }
    p.rot = a;
  }
  // ---------- Cambios de jugador ----------
  setCtrl(team, idx, announce) {
    const h = this.m.humans[team];
    if (h.ctrl === idx) return;
    if (h.ctrl >= 0) this.m.players[h.ctrl].pending = null;
    h.ctrl = idx;
    h.lastSwitchT = this.m.tick;
    h.pressCtx = {};
    if (announce) this.m.emit({ k: "switch", team, p: idx });
  }
  nearestToBall(team, exclude, allowGk) {
    const m = this.m;
    let best = null;
    let bd = 1e9;
    for (const p of m.teamPlayers(team)) {
      if (p.i === exclude) continue;
      if (p.role === "GK" && !allowGk) continue;
      const d = dist(p.x, p.z, m.ball.x, m.ball.z);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    return best ?? m.teamPlayers(team)[1];
  }
  manualSwitch(team) {
    const m = this.m;
    const h = m.humans[team];
    if (m.ball.owner >= 0 && m.players[m.ball.owner].team === team) return;
    const nearGoal = Math.abs(m.ball.x - m.ownGoalX(team)) < 22 && Math.abs(m.ball.z) < 22;
    const now = m.tick;
    if (now - this.lastL1[team] > 40 || this.switchOrder[team].length === 0) {
      const cands = m.teamPlayers(team).filter((p) => p.i !== h.ctrl && (p.role !== "GK" || nearGoal));
      const it = m.ai.interceptTime;
      const loose = m.ball.owner < 0;
      cands.sort((a, c) => loose ? it[a.i] - it[c.i] : dist(a.x, a.z, m.ball.x, m.ball.z) - dist(c.x, c.z, m.ball.x, m.ball.z));
      this.switchOrder[team] = cands.slice(0, 4).map((p) => p.i);
    }
    this.lastL1[team] = now;
    const next = this.switchOrder[team].shift();
    if (next !== void 0) {
      this.switchOrder[team].push(h.ctrl);
      this.setCtrl(team, next, true);
    }
  }
  directionalSwitch(team, dx, dz) {
    const m = this.m;
    const h = m.humans[team];
    const c = m.players[h.ctrl];
    let best = null;
    let bs = 1e9;
    for (const p of m.teamPlayers(team)) {
      if (p.i === h.ctrl || p.role === "GK") continue;
      const vx = p.x - c.x;
      const vz = p.z - c.z;
      const d = Math.hypot(vx, vz) || 1;
      const cos = (vx * dx + vz * dz) / d;
      if (cos < 0.5) continue;
      const s = d * (1.6 - cos);
      if (s < bs) {
        bs = s;
        best = p;
      }
    }
    if (best) this.setCtrl(team, best.i, true);
  }
  // ---------- Eventos del partido ----------
  onPossession(p, _prevTeam) {
    const h = this.m.humans[p.team];
    if (h.present && h.connected && h.ctrl !== p.i) this.setCtrl(p.team, p.i, true);
    p.pending = null;
  }
  onKick(p, kind, target) {
    const m = this.m;
    const h = m.humans[p.team];
    if (h.present && h.connected && h.ctrl === p.i && target >= 0 && kind !== "shot" && h.prefs.autoSwitch) {
      this.setCtrl(p.team, target, true);
    } else if (h.present && h.connected && h.ctrl === p.i && target >= 0) {
      this.setCtrl(p.team, target, true);
    }
  }
  onRestart() {
    const m = this.m;
    const r = m.restart;
    if (!r) return;
    for (const team of [0, 1]) {
      const h = m.humans[team];
      if (!h.present) continue;
      h.pressCtx = {};
      if (r.team === team) this.setCtrl(team, r.taker, false);
      else this.setCtrl(team, this.nearestToBall(team, -1, r.kind === "penalty").i, false);
      if (r.kind === "penalty" && r.team !== team) this.setCtrl(team, m.gk(team).i, false);
    }
  }
};

// server/AIController.ts
var other2 = (t) => t === 0 ? 1 : 0;
var AIController = class {
  constructor(m) {
    this.m = m;
  }
  m;
  interceptTime = new Float32Array(22);
  interceptX = new Float32Array(22);
  interceptZ = new Float32Array(22);
  interceptY = new Float32Array(22);
  pred = [];
  predTick = -99;
  decideTick = 0;
  supportT = new Float32Array(22);
  supX = new Float32Array(22);
  supZ = new Float32Array(22);
  supRole = new Uint8Array(22);
  thinkT = new Float32Array(22);
  holdT = 0;
  lastOwner = -1;
  celebrate = null;
  shotPlan = /* @__PURE__ */ new Map();
  // ================= Bucle =================
  update(dt) {
    const m = this.m;
    if (m.phase === "intro" || m.phase === "halftime" || m.phase === "fulltime" || m.phase === "paused") return;
    this.updateIntercepts();
    if (m.phase === "goal") {
      this.updateCelebration();
      return;
    }
    this.celebrate = null;
    if (m.phase === "restart") {
      this.updateRestart(dt);
      return;
    }
    if (++this.decideTick % 3 === 0) {
      for (const team of [0, 1]) this.decideTeam(team);
    }
    for (const p of m.players) {
      if (m.isHumanCtrl(p)) continue;
      if (p.role === "GK") this.goalkeeper(p, dt);
      if (m.ball.owner === p.i && m.live) this.onBall(p, dt);
      this.headerDecision(p);
    }
  }
  // ================= Intercepciones =================
  updateIntercepts() {
    const m = this.m;
    const b = m.ball;
    if (b.owner >= 0) {
      const o = m.players[b.owner];
      for (const p of m.players) {
        const d = dist(p.x, p.z, o.x, o.z);
        this.interceptTime[p.i] = p === o ? 0 : d / Math.max(4, sprintSpeed(p.attrs.pac, p.stamina) * 0.9);
        this.interceptX[p.i] = b.x;
        this.interceptZ[p.i] = b.z;
        this.interceptY[p.i] = b.y;
      }
      return;
    }
    if (m.tick - this.predTick >= 3) {
      this.pred = predictBall(b, 3.5, 1 / 20);
      this.predTick = m.tick;
    }
    const pred = this.pred;
    for (const p of m.players) {
      const sp = Math.max(4, sprintSpeed(p.attrs.pac, p.stamina) * 0.92);
      const reach = p.role === "GK" && m.inOwnArea(p.team, p.x, p.z, 1) ? 1 : 0.6;
      const maxY = p.role === "GK" && m.inOwnArea(p.team, p.x, p.z, 1) ? 2.4 : 2.2;
      let found = false;
      for (const q of pred) {
        if (q.y > maxY) continue;
        const need = Math.max(0, dist(p.x, p.z, q.x, q.z) - reach) / sp + (p.lock > 0 ? p.lock : 0) + 0.12;
        if (need <= q.t || q === pred[pred.length - 1]) {
          this.interceptTime[p.i] = Math.max(need, q.t);
          this.interceptX[p.i] = q.x;
          this.interceptZ[p.i] = q.z;
          this.interceptY[p.i] = q.y;
          found = true;
          break;
        }
      }
      if (!found) {
        const q = pred[pred.length - 1];
        this.interceptTime[p.i] = 9;
        this.interceptX[p.i] = q.x;
        this.interceptZ[p.i] = q.z;
        this.interceptY[p.i] = q.y;
      }
    }
  }
  // ================= Posición base según formación =================
  basePos(p, bx, bz, state) {
    const m = this.m;
    const slot = m.rosters[p.team].slots[p.slot];
    const dirA = m.attackDir(p.team);
    const ballD = (bx * dirA + PITCH.halfL) / PITCH.length;
    const ballL = bz * dirA / PITCH.halfW;
    const ment = m.mentality[p.team] * 0.035;
    let d;
    let l;
    if (state === "att") {
      d = slot.d + 0.1 + (ballD - 0.45) * 0.55 + ment;
      l = slot.l * 1.1 + ballL * 0.18;
      if (p.role === "DF" && Math.abs(slot.l) > 0.6 && m.mentality[p.team] >= 0 && Math.sign(slot.l) === Math.sign(ballL)) d += 0.08;
    } else if (state === "def") {
      const block = (ballD - 0.5) * 0.48;
      d = 0.42 + (slot.d - 0.42) * 0.75 + block - 0.03 + ment + (m.highPress[p.team] ? 0.06 : 0);
      l = slot.l * 0.7 + ballL * 0.33;
      if (p.role !== "FW") d = Math.min(d, ballD - 0.02);
    } else {
      d = slot.d + (ballD - 0.5) * 0.5 + ment;
      l = slot.l * 0.9 + ballL * 0.25;
    }
    if (p.role === "DF") d = clamp2(d, 0.06, state === "att" ? 0.66 : 0.52);
    d = clamp2(d, 0.05, 0.94);
    if (state !== "def") {
      const off = this.offsideLineD(p.team);
      if (d > off - 6e-3 && ballD < off) d = off - 6e-3;
    }
    l = clamp2(l, -0.94, 0.94);
    return { x: (d * PITCH.length - PITCH.halfL) * dirA, z: l * PITCH.halfW * dirA };
  }
  /** Profundidad (0..1, marco del equipo) del penúltimo defensor rival. */
  offsideLineD(team) {
    const m = this.m;
    const dirA = m.attackDir(team);
    const ds = m.teamPlayers(other2(team)).map((o) => (o.x * dirA + PITCH.halfL) / PITCH.length).sort((a, c) => c - a);
    return Math.max(ds[1] ?? 0.5, 0.5);
  }
  // ================= Decisión de equipo =================
  decideTeam(team) {
    const m = this.m;
    const b = m.ball;
    const att = m.attackingTeam();
    const state = att === team ? "att" : att === -1 ? "loose" : "def";
    const mates = m.teamPlayers(team);
    const free = mates.filter((p) => !m.isHumanCtrl(p) && p.role !== "GK");
    const assigned = /* @__PURE__ */ new Set();
    const dirA = m.attackDir(team);
    const ownGx = m.ownGoalX(team);
    const prevSup = new Set(free.filter((p) => this.supRole[p.i] === 1).map((p) => p.i));
    for (const p of free) this.supRole[p.i] = 0;
    for (const p of free) {
      const bp = this.basePos(p, b.x, b.z, state);
      p.tx = bp.x;
      p.tz = bp.z;
      p.tSprint = false;
      p.tFace = false;
      p.aiRole = "form";
    }
    if (state === "def") {
      for (const p of free) {
        const behind = (p.x - b.x) * dirA > 0;
        if (dist(p.x, p.z, p.tx, p.tz) > 9 && (behind || Math.abs(b.x - ownGx) < 40)) p.tSprint = true;
      }
    }
    if (state !== "att") {
      const dfs = free.filter((p) => p.role === "DF");
      if (dfs.length >= 2) {
        const depth = (x) => x * dirA;
        const line = Math.min(...dfs.map((p) => depth(p.tx)));
        for (const p of dfs) {
          const slot = m.rosters[team].slots[p.slot];
          p.tx = (line + (Math.abs(slot.l) > 0.6 ? 0.8 : 0)) * dirA;
        }
      }
    }
    if (b.owner < 0) {
      const passTo = b.passTarget >= 0 && m.players[b.passTarget].team === team ? m.players[b.passTarget] : null;
      if (passTo && !m.isHumanCtrl(passTo)) {
        passTo.tx = this.interceptX[passTo.i];
        passTo.tz = this.interceptZ[passTo.i];
        passTo.tSprint = true;
        passTo.aiRole = "receive";
        assigned.add(passTo.i);
      }
      if (!passTo) {
        const sorted = [...mates].filter((p) => p.role !== "GK").sort((a, c) => this.interceptTime[a.i] - this.interceptTime[c.i]);
        const oppBest = Math.min(...m.teamPlayers(other2(team)).map((p) => this.interceptTime[p.i]));
        let n = 0;
        for (const p of sorted) {
          if (n >= 2) break;
          n++;
          if (m.isHumanCtrl(p)) continue;
          if (n === 2 && this.interceptTime[p.i] > oppBest + 1) break;
          p.tx = this.interceptX[p.i];
          p.tz = this.interceptZ[p.i];
          p.tSprint = this.interceptTime[p.i] < 3 || n === 1;
          p.aiRole = "chase";
          assigned.add(p.i);
        }
      } else if (state === "def" || b.lastTeam !== team) {
        let best = null;
        for (const p of free) if (!best || this.interceptTime[p.i] < this.interceptTime[best.i]) best = p;
        if (best && this.interceptTime[best.i] < 2.5 * m.diff.intercept) {
          best.tx = this.interceptX[best.i];
          best.tz = this.interceptZ[best.i];
          best.tSprint = true;
          best.aiRole = "intercept";
          assigned.add(best.i);
        }
      }
      if (passTo === null && b.passTarget >= 0 && m.players[b.passTarget].team !== team) {
        let best = null;
        for (const p of free) if (!best || this.interceptTime[p.i] < this.interceptTime[best.i]) best = p;
        const recv = m.players[b.passTarget];
        if (best && this.interceptTime[best.i] / m.diff.intercept < this.interceptTime[recv.i] + 0.3) {
          best.tx = this.interceptX[best.i];
          best.tz = this.interceptZ[best.i];
          best.tSprint = true;
          best.aiRole = "intercept";
          assigned.add(best.i);
        }
      }
    }
    if (state === "att" && b.owner >= 0) {
      const carrier = m.players[b.owner];
      const sup = free.filter((p) => p !== carrier && !assigned.has(p.i)).sort((a, c) => dist(a.x, a.z, carrier.x, carrier.z) - dist(c.x, c.z, carrier.x, carrier.z)).slice(0, 2);
      for (const p of sup) {
        this.supportT[p.i] -= 0.05;
        if (this.supportT[p.i] <= 0 || !prevSup.has(p.i)) {
          const s = this.supportSpot(carrier, p);
          this.supportT[p.i] = 0.7;
          this.supX[p.i] = s.x;
          this.supZ[p.i] = s.z;
        }
        this.supRole[p.i] = 1;
        p.tx = this.supX[p.i];
        p.tz = this.supZ[p.i];
        p.aiRole = "support";
        p.tSprint = dist(p.x, p.z, p.tx, p.tz) > 7;
        assigned.add(p.i);
      }
      const carrierD = carrier.x * dirA;
      if (carrierD > -20) {
        const lineX = (this.offsideLineD(team) * PITCH.length - PITCH.halfL) * dirA;
        for (const p of free) {
          if (assigned.has(p.i) || p === carrier) continue;
          if (p.role !== "FW" && !(p.role === "MF" && m.rosters[team].slots[p.slot].d > 0.55)) continue;
          p.runT -= 0.05;
          if (p.runT < -4.5) p.runT = 2.4;
          if (p.runT > 0) {
            const phase = 2.4 - p.runT;
            const ahead = phase < 0.7 ? -0.6 : 7;
            p.tx = lineX + ahead * dirA;
            p.tz = clamp2(p.z + (p.z > 0 ? -1 : 1) * 1.5, -PITCH.halfW + 3, PITCH.halfW - 3);
            if (Math.abs(p.tx) > PITCH.halfL - 3) p.tx = Math.sign(p.tx) * (PITCH.halfL - 3);
            p.tSprint = phase >= 0.7;
            p.aiRole = "run";
            assigned.add(p.i);
          }
        }
      }
    }
    if (state === "def" && b.owner >= 0) {
      const carrier = m.players[b.owner];
      const h = m.humans[team];
      const humanCtrl = h.present && h.connected && h.ctrl >= 0 ? m.players[h.ctrl] : null;
      const humanNear = humanCtrl && dist(humanCtrl.x, humanCtrl.z, carrier.x, carrier.z) < 9;
      const byDist = free.filter((p) => !assigned.has(p.i)).sort((a, c) => dist(a.x, a.z, carrier.x, carrier.z) - dist(c.x, c.z, carrier.x, carrier.z));
      let idx = 0;
      const gl = dist(ownGx, 0, carrier.x, carrier.z) || 1;
      const ux = (ownGx - carrier.x) / gl;
      const uz = -carrier.z / gl;
      const pressAllowed = !humanNear || m.teamPress[team];
      const pressDist = (m.highPress[team] ? 40 : 28) * m.diff.press;
      if (pressAllowed && byDist[0] && dist(byDist[0].x, byDist[0].z, carrier.x, carrier.z) < pressDist) {
        const p = byDist[idx++];
        this.press(p, carrier, ux, uz);
        assigned.add(p.i);
      }
      if (m.teamPress[team] && byDist[idx]) {
        const p = byDist[idx++];
        this.press(p, carrier, ux, uz);
        assigned.add(p.i);
      }
      const cov = byDist.find((p) => !assigned.has(p.i));
      if (cov) {
        cov.tx = carrier.x + ux * 7;
        cov.tz = carrier.z + uz * 7;
        cov.tSprint = dist(cov.x, cov.z, cov.tx, cov.tz) > 6;
        cov.aiRole = "cover";
        assigned.add(cov.i);
      }
      const attackers = m.teamPlayers(other2(team)).filter((o) => o !== carrier && o.role !== "GK" && Math.abs(o.x - ownGx) < 55);
      const markers = free.filter((p) => !assigned.has(p.i) && p.role !== "FW");
      const pairs = [];
      for (const mk of markers) for (const o of attackers) {
        const d = dist(mk.tx, mk.tz, o.x, o.z);
        if (d < 15) pairs.push([d, mk, o]);
      }
      pairs.sort((a, c) => a[0] - c[0]);
      const usedM = /* @__PURE__ */ new Set();
      const usedO = /* @__PURE__ */ new Set();
      for (const [, mk, o] of pairs) {
        if (usedM.has(mk.i) || usedO.has(o.i)) continue;
        usedM.add(mk.i);
        usedO.add(o.i);
        const ol = dist(ownGx, 0, o.x, o.z) || 1;
        const mx = o.x + (ownGx - o.x) / ol * 1.6 + (b.x - o.x) * 0.04;
        const mz = o.z + (0 - o.z) / ol * 1.6 + (b.z - o.z) * 0.04;
        const s = m.diff.mark * (Math.abs(o.x - ownGx) < 35 ? 0.9 : 0.6);
        mk.tx = lerp(mk.tx, mx, s);
        mk.tz = lerp(mk.tz, mz, s);
        mk.aiRole = "mark";
        if (dist(mk.x, mk.z, mk.tx, mk.tz) > 5) mk.tSprint = true;
      }
    }
    for (const p of free) {
      if (dist(p.x, p.z, p.tx, p.tz) < 0.6 && Math.hypot(p.vx, p.vz) < 0.8 && !p.tFace) {
        const a = Math.atan2(b.z - p.z, b.x - p.x);
        p.rot = wrapAngle(p.rot + clamp2(wrapAngle(a - p.rot), -0.25, 0.25));
      }
      p.tx = clamp2(p.tx, -PITCH.halfL + 0.5, PITCH.halfL - 0.5);
      p.tz = clamp2(p.tz, -PITCH.halfW + 0.5, PITCH.halfW - 0.5);
      if (p.stamina < 0.2) p.tSprint = false;
    }
  }
  press(p, carrier, ux, uz) {
    const m = this.m;
    const b = m.ball;
    const d = dist(p.x, p.z, carrier.x, carrier.z);
    const cs = Math.hypot(carrier.vx, carrier.vz);
    if (d > 5) {
      p.tx = carrier.x + ux * 2 + carrier.vx * 0.45;
      p.tz = carrier.z + uz * 2 + carrier.vz * 0.45;
      p.tSprint = true;
    } else {
      p.tx = b.x + carrier.vx * 0.15 + ux * 0.3;
      p.tz = b.z + carrier.vz * 0.15 + uz * 0.3;
      p.tSprint = cs > 4;
    }
    p.aiRole = "press";
    if (d < 2.4 && cs < 4) {
      p.tFace = true;
      p.tFaceX = b.x;
      p.tFaceZ = b.z;
    }
    const toB = Math.atan2(b.z - p.z, b.x - p.x);
    const facing = Math.abs(wrapAngle(toB - p.rot)) < 1;
    const db = dist(p.x, p.z, b.x, b.z);
    if (db < 1.5 && facing && p.tackleCd <= 0 && p.lock <= 0 && p.unbalT <= 0) {
      const rate = 0.09 * m.diff.press * (p.attrs.def / 80);
      if (m.rng.chance(rate)) attemptTackle(m, p);
    } else if (db > 1.6 && db < 2.6 && facing && cs > 3 && p.tackleCd <= 0 && m.rng.chance(6e-3 * m.diff.press)) {
      startSlide(m, p, Math.cos(toB), Math.sin(toB));
    }
  }
  supportSpot(carrier, p) {
    const m = this.m;
    const dirA = m.attackDir(p.team);
    const angles = [-0.6, 0.6, -1.2, 1.2, -2, 2];
    const off = (this.offsideLineD(p.team) * PITCH.length - PITCH.halfL) * dirA;
    let best = { x: p.x, z: p.z };
    let bs = -1e9;
    for (const a of angles) {
      for (const r of [10, 15]) {
        const ang = (dirA > 0 ? 0 : Math.PI) + a;
        const x = clamp2(carrier.x + Math.cos(ang) * r, -PITCH.halfL + 2, PITCH.halfL - 2);
        const z = clamp2(carrier.z + Math.sin(ang) * r, -PITCH.halfW + 1.5, PITCH.halfW - 1.5);
        if (x * dirA > off * dirA - 0.5 && x * dirA > carrier.x * dirA) continue;
        let open = 9;
        let lane = 9;
        for (const o of m.players) {
          if (o.team === p.team) continue;
          open = Math.min(open, dist(o.x, o.z, x, z));
          const vx = x - carrier.x;
          const vz = z - carrier.z;
          const L2 = vx * vx + vz * vz;
          const t = clamp2(((o.x - carrier.x) * vx + (o.z - carrier.z) * vz) / L2, 0, 1);
          lane = Math.min(lane, dist(o.x, o.z, carrier.x + vx * t, carrier.z + vz * t));
        }
        let crowd = 0;
        for (const t of m.teamPlayers(p.team)) if (t !== p && t !== carrier && dist(t.x, t.z, x, z) < 6) crowd += 1;
        const score = open * 0.5 + Math.min(lane, 4) * 0.6 + (x - carrier.x) * dirA * 0.08 - dist(p.x, p.z, x, z) * 0.12 - crowd * 1.2;
        if (score > bs) {
          bs = score;
          best = { x, z };
        }
      }
    }
    return best;
  }
  // ================= Decisiones con balón (IA) =================
  onBall(p, dt) {
    const m = this.m;
    const b = m.ball;
    if (p.lock > 0) return;
    if (b.held) {
      this.holdT += dt;
      p.tx = p.x;
      p.tz = p.z;
      if (this.holdT > 1.6 + m.rng.float()) {
        this.holdT = 0;
        const t = findPassTarget(m, p, m.attackDir(p.team), 0, "ground", "asistido");
        const openT = t && this.openness(t) > 6 && dist(t.x, t.z, p.x, p.z) < 30;
        if (openT) doPass(m, p, "ground", 0.5, t.x - p.x, t.z - p.z, "asistido", t, true);
        else doPass(m, p, "lob", 0.9, m.attackDir(p.team), m.rng.range(-0.4, 0.4), "asistido", void 0, true);
      }
      return;
    }
    this.holdT = 0;
    this.thinkT[p.i] -= dt;
    const dirA = m.attackDir(p.team);
    const gx = m.oppGoalX(p.team);
    const dGoal = Math.hypot(gx - p.x, p.z);
    let nearOpp = 99;
    for (const o of m.players) if (o.team !== p.team) nearOpp = Math.min(nearOpp, dist(o.x, o.z, p.x, p.z));
    if (this.lastOwner !== p.i) {
      this.lastOwner = p.i;
      this.thinkT[p.i] = nearOpp < 1.8 ? 0.12 : 0.35 + m.rng.float() * 0.35;
    }
    if (this.thinkT[p.i] > 0 && nearOpp > 1.6) {
      this.dribble(p);
      return;
    }
    this.thinkT[p.i] = 0.25 + m.rng.float() * 0.25 + m.diff.react * 0.5;
    if (m.inOwnArea(p.team, p.x, p.z, 3) && nearOpp < 3.5) {
      doClear(m, p, dirA, p.z > 0 ? 0.5 : -0.5);
      return;
    }
    const lane = this.shotLane(p);
    const angOk = Math.abs(p.z) < 20 || dGoal < 16;
    const shootScore = dGoal < 30 && angOk ? (32 - dGoal) / 30 * (0.45 + lane * 0.55) * (p.attrs.sho / 82) : 0;
    if (shootScore > 0.33 || dGoal < 15 && angOk && m.rng.chance(0.75) || dGoal < 23 && angOk && lane > 0.5 && m.rng.chance(0.45)) {
      const aimZ = (m.rng.chance(0.5) ? 1 : -1) * 0.7;
      const toG = Math.atan2(-p.z + aimZ * 3, gx - p.x);
      doShot(m, p, clamp2(0.55 + dGoal / 45, 0.5, 0.95), Math.cos(toG), Math.sin(toG), dGoal < 18 && m.rng.chance(0.4), "semi");
      return;
    }
    const attThird = p.x * dirA > PITCH.halfL - 30;
    if (attThird && Math.abs(p.z) > 14) {
      const inBox = m.teamPlayers(p.team).filter((t) => t !== p && Math.abs(gx - t.x) < 18 && Math.abs(t.z) < 18).length;
      if (inBox >= 1 && (nearOpp < 5 || m.rng.chance(0.5))) {
        doCross(m, p, 0.7, 0, -Math.sign(p.z));
        return;
      }
    }
    const opt = this.bestPass(p);
    let spaceAhead = 99;
    for (const o of m.players) {
      if (o.team === p.team) continue;
      const fx = (o.x - p.x) * dirA;
      if (fx > -1 && fx < 12 && Math.abs(o.z - p.z) < fx * 0.8 + 2) spaceAhead = Math.min(spaceAhead, dist(o.x, o.z, p.x, p.z));
    }
    const dribbleScore = (spaceAhead > 9 ? 1.25 : spaceAhead > 5 ? 0.8 : nearOpp > 3 ? 0.5 : 0) + (p.attrs.dri - 75) * 0.015;
    if (opt && (opt.score > dribbleScore || nearOpp < 2)) {
      const through = opt.through;
      doPass(m, p, through ? "through" : opt.kind, opt.kind === "lob" ? 0.7 : 0.5, opt.t.x - p.x, opt.t.z - p.z, "asistido", opt.t);
      return;
    }
    this.dribble(p);
  }
  dribble(p) {
    const m = this.m;
    const dirA = m.attackDir(p.team);
    const gx = m.oppGoalX(p.team);
    let ax = gx - p.x;
    let az = (Math.abs(p.x - gx) < 30 ? 0 : p.z * 0.3) - p.z;
    const al = Math.hypot(ax, az) || 1;
    ax /= al;
    az /= al;
    let free = true;
    for (const o of m.players) {
      if (o.team === p.team) continue;
      const d = dist(o.x, o.z, p.x, p.z);
      if (d < 7) {
        const w = (7 - d) / 7;
        ax -= (o.x - p.x) / d * w * 0.9;
        az -= (o.z - p.z) / d * w * 0.9;
        const ahead = (o.x - p.x) * dirA > 0;
        if (ahead && d < 5) free = false;
      }
    }
    if (Math.abs(p.z) > PITCH.halfW - 4) az -= Math.sign(p.z) * 0.8;
    const l = Math.hypot(ax, az) || 1;
    p.tx = p.x + ax / l * 5;
    p.tz = p.z + az / l * 5;
    p.tSprint = free && p.stamina > 0.3;
    p.tFace = false;
  }
  openness(t) {
    let open = 99;
    for (const o of this.m.players) if (o.team !== t.team) open = Math.min(open, dist(o.x, o.z, t.x, t.z));
    return open;
  }
  shotLane(p) {
    const m = this.m;
    const gx = m.oppGoalX(p.team);
    let lane = 1;
    for (const o of m.players) {
      if (o.team === p.team || o.role === "GK") continue;
      const vx = gx - p.x;
      const vz = -p.z;
      const L2 = vx * vx + vz * vz;
      const t = clamp2(((o.x - p.x) * vx + (o.z - p.z) * vz) / L2, 0, 1);
      const d = dist(o.x, o.z, p.x + vx * t, p.z + vz * t);
      if (t > 0.02 && d < 1.5) lane -= 0.4;
    }
    return clamp2(lane, 0, 1);
  }
  /** Margen (s) del rival que mejor puede cortar un pase raso; > 0 = se puede interceptar. */
  passRisk(p, tx, tz, speed2) {
    const m = this.m;
    const vx = tx - p.x;
    const vz = tz - p.z;
    const L = Math.hypot(vx, vz) || 1;
    const ux = vx / L;
    const uz = vz / L;
    let worst = -9;
    for (const o of m.players) {
      if (o.team === p.team) continue;
      const s = clamp2((o.x - p.x) * ux + (o.z - p.z) * uz, 0, L);
      const lat = Math.abs(-(o.x - p.x) * uz + (o.z - p.z) * ux);
      const tBall = s / Math.max(6, speed2 * 0.85);
      const reachSpeed = sprintSpeed(o.attrs.pac, o.stamina) * 0.9 * m.diff.intercept;
      const tOpp = Math.max(0, lat - 0.75) / reachSpeed + 0.22;
      worst = Math.max(worst, tBall - tOpp);
    }
    return worst;
  }
  bestPass(p) {
    const m = this.m;
    const dirA = m.attackDir(p.team);
    const offX = this.offsideLineD(p.team) * PITCH.length - PITCH.halfL;
    let best = null;
    for (const t of m.teamPlayers(p.team)) {
      if (t === p) continue;
      const d = dist(t.x, t.z, p.x, p.z);
      if (d < 4 || d > 45) continue;
      const prog = (t.x - p.x) * dirA;
      if (t.x * dirA > offX && prog > 0) continue;
      const open = this.openness(t);
      const lead = d / 15;
      const tx = t.x + t.vx * lead * 0.8;
      const tz = t.z + t.vz * lead * 0.8;
      const v = Math.min(12 + p.attrs.pas * 0.17, 9 + d * 0.38);
      const risk = this.passRisk(p, tx, tz, v);
      let kind = "ground";
      let score = prog * 0.03 + Math.min(open, 8) * 0.08 - d * 0.012;
      if (risk > 0) {
        if (d > 18 && open > 5) {
          kind = "lob";
          score -= 0.35;
        } else score -= 1.5 + risk;
      } else score += Math.min(-risk, 0.6) * 0.5;
      if (open < 2.2) score -= 0.7;
      if (t.role === "GK") score -= 0.6;
      if (!best || score > best.score) best = { t, kind, score };
    }
    for (const t of m.teamPlayers(p.team)) {
      if (t === p || t.role === "GK" || t.role === "DF") continue;
      const fwdV = t.vx * dirA;
      if (fwdV < 3) continue;
      if (t.x * dirA > offX + 0.2) continue;
      const tx = clamp2(t.x + dirA * 8 + t.vx * 0.6, -PITCH.halfL + 4, PITCH.halfL - 4);
      const tz = clamp2(t.z + t.vz * 0.8, -PITCH.halfW + 2, PITCH.halfW - 2);
      let free = 99;
      for (const o of m.players) if (o.team !== p.team) free = Math.min(free, dist(o.x, o.z, tx, tz) - dist(t.x, t.z, tx, tz) * 0.9);
      const d = dist(p.x, p.z, tx, tz);
      if (free < 1.5 || d > 40) continue;
      const risk = this.passRisk(p, tx, tz, Math.min(24, 9 + d * 0.35));
      if (risk > -0.1) continue;
      const score = 1 + (tx - p.x) * dirA * 0.03 + Math.min(free, 6) * 0.08;
      if (!best || score > best.score) best = { t, kind: "ground", score, through: true };
    }
    return best;
  }
  headerDecision(p) {
    const m = this.m;
    const b = m.ball;
    if (b.owner >= 0 || p.pending || p.lock > 0 || !m.live) return;
    const d = dist(p.x, p.z, b.x, b.z);
    if (d > 1.8) return;
    const dirA = m.attackDir(p.team);
    const nearOppGoal = Math.abs(m.oppGoalX(p.team) - b.x) < 17 && Math.abs(b.z) < 14;
    const inOwnBox = m.inOwnArea(p.team, b.x, b.z, 3);
    const ownThird = Math.abs(m.ownGoalX(p.team) - b.x) < 30;
    const approaching = b.vx * (p.x - b.x) + b.vz * (p.z - b.z) > 0;
    if (!approaching) return;
    let contested = false;
    for (const o of m.players) if (o.team !== p.team && dist(o.x, o.z, b.x, b.z) < 2.5) contested = true;
    if (b.y > 1 && b.y < 2.5 && b.vy < 2) {
      if (p.role === "GK" && m.inOwnArea(p.team, p.x, p.z)) return;
      let btn = null;
      if (nearOppGoal && b.lastTeam === p.team) btn = "square";
      else if (nearOppGoal) btn = contested ? "square" : null;
      else if (inOwnBox || ownThird && contested) btn = "circle";
      else if (contested && b.y > 1.4) btn = "cross";
      if (!btn) return;
      p.pending = { btn, power: 0.7, dx: dirA, dz: 0, finesse: false, ttl: 0.5 };
      if (p.anim !== Anim.Header) m.setAnim(p, Anim.Header, 0.6, 0);
    } else if (nearOppGoal && b.y > 0.3 && b.y <= 1 && Math.hypot(b.vx, b.vz) > 6 && b.lastTeam === p.team) {
      p.pending = { btn: "square", power: 0.75, dx: dirA, dz: 0, finesse: false, ttl: 0.4 };
    } else if (inOwnBox && b.lastTeam !== p.team && b.y <= 1 && Math.hypot(b.vx, b.vz) > 8 && p.role !== "GK" && contested) {
      p.pending = { btn: "circle", power: 0.8, dx: dirA, dz: 0, finesse: false, ttl: 0.4 };
    }
  }
  // ================= Porteros =================
  goalkeeper(gk, _dt) {
    const m = this.m;
    const b = m.ball;
    if (gk.lock > 0 || b.owner === gk.i) return;
    const team = gk.team;
    const gx = m.ownGoalX(team);
    const sgn = Math.sign(gx);
    gk.tFace = false;
    gk.tSprint = false;
    if (b.owner < 0 && m.live) {
      const myT = this.interceptTime[gk.i];
      const ix = this.interceptX[gk.i];
      const iz = this.interceptZ[gk.i];
      let oppT = 99;
      for (const o of m.teamPlayers(other2(team))) oppT = Math.min(oppT, this.interceptTime[o.i]);
      let mateT = 99;
      for (const o of m.teamPlayers(team)) if (o !== gk) mateT = Math.min(mateT, this.interceptTime[o.i]);
      const inBox = m.inOwnArea(team, ix, iz, -0.5);
      const dangerous = b.kickKind !== "shot" || b.shotTeam === team;
      if (inBox && dangerous && myT < oppT - 0.05 && (myT < mateT + 0.3 || oppT < 1.5)) {
        gk.tx = ix;
        gk.tz = iz;
        gk.tSprint = true;
        gk.aiRole = "claim";
        return;
      }
    }
    const carrier = b.owner >= 0 ? m.players[b.owner] : null;
    const db = dist(b.x, b.z, gx, 0);
    let out;
    if (db > 40) out = clamp2(5 + (db - 40) * 0.12, 5, 13);
    else out = clamp2(0.9 + db * 0.09, 0.9, 3.5);
    if (carrier && carrier.team !== team && db < 16) out = clamp2(db * 0.38, 1.5, 6);
    if (m.gkRush[team] && carrier && carrier.team !== team) out = Math.max(out, db - 2);
    const ux = (b.x - gx) / (db || 1);
    const uz = (b.z - 0) / (db || 1);
    let tx = gx + ux * out;
    let tz = uz * out;
    if (Math.abs(tx - gx) < 0.4) tx = gx - sgn * 0.4;
    tz = clamp2(tz, -GOAL.halfW - 1.5, GOAL.halfW + 1.5);
    if (db > 40) tz = clamp2(b.z * 0.15, -6, 6);
    gk.tx = tx;
    gk.tz = tz;
    gk.tSprint = dist(gk.x, gk.z, tx, tz) > 5;
    gk.aiRole = "gk";
    if (dist(gk.x, gk.z, tx, tz) < 1.5 && db < 40) {
      gk.tFace = true;
      gk.tFaceX = b.x;
      gk.tFaceZ = b.z;
    }
  }
  /** Paradas: planificación de estiradas y resolución del contacto. */
  checkSaves() {
    const m = this.m;
    const b = m.ball;
    if (b.owner >= 0 || b.kickKind !== "shot" || b.shotTeam < 0) return;
    const defTeam = other2(b.shotTeam);
    const gk = m.gk(defTeam);
    if (gk.savedKick === b.kickId || m.testNoGk) return;
    const gx = m.ownGoalX(defTeam);
    const sgn = Math.sign(gx);
    let plan = this.shotPlan.get(gk.i);
    if (!plan || plan.kick !== b.kickId) {
      plan = { kick: b.kickId, t0: m.tick, planned: false };
      this.shotPlan.set(gk.i, plan);
    }
    const elapsed = (m.tick - plan.t0) / 60;
    const react = 0.08 + (1 - gk.attrs.gk / 100) * 0.3 + m.diff.react * 0.25;
    if (!plan.planned && elapsed >= react && gk.lock <= 0 && (b.x - gk.x) * sgn < 0) {
      plan.planned = true;
      const pred = predictBall(b, 1.6, 1 / 60);
      let hit = null;
      for (const q of pred) {
        if ((q.x - gk.x) * sgn >= 0) {
          hit = q;
          break;
        }
      }
      if (hit) {
        const atLine = pred.find((q) => (q.x - gx) * sgn >= 0) ?? hit;
        const onTarget = Math.abs(atLine.z) < GOAL.halfW + 0.4 && atLine.y < GOAL.height + 0.3;
        const lateral = hit.z - gk.z;
        const reach = 1.1 + gk.attrs.gk * 0.022;
        if (onTarget && Math.abs(lateral) > 0.65 && Math.abs(lateral) < reach + 0.8) {
          const tLeft = Math.max(0.18, hit.t);
          const vz = clamp2(lateral / tLeft, -7, 7);
          gk.diveX = 0;
          gk.diveZ = vz;
          gk.rot = Math.atan2(0, -sgn);
          m.setAnim(gk, Anim.Dive, 1.1, 1.1);
          gk.jumpY = clamp2(hit.y - 0.6, 0, 1.6);
        } else if (onTarget) {
          gk.tx = gk.x;
          gk.tz = hit.z;
        }
      }
    }
    const diving = gk.anim === Anim.Dive && gk.animT < 0.7;
    const reachH = diving ? 1.25 : 0.8;
    const bodyZ = gk.z + (diving ? Math.sign(gk.diveZ) * 0.5 : 0);
    const d = Math.hypot(b.x - gk.x, b.z - bodyZ);
    const maxY = diving ? 0.3 + gk.jumpY + 2 : 2.35;
    if (d < reachH && b.y < maxY) {
      gk.savedKick = b.kickId;
      const sp = Math.hypot(b.vx, b.vy, b.vz);
      const edge = diving ? clamp2(Math.abs(b.z - gk.z) / (1.1 + gk.attrs.gk * 0.022), 0, 1) : 0;
      let pSave = diving ? 0.5 + (gk.attrs.gk - 70) * 0.018 - Math.max(0, sp - 20) * 0.02 - edge * 0.3 : 0.82 + (gk.attrs.gk - 70) * 0.01 - Math.max(0, sp - 22) * 0.015;
      pSave = clamp2(pSave + m.diff.gk, 0.05, 0.96);
      if (m.rng.chance(pSave)) {
        m.stats.saves[defTeam]++;
        if (!b.shotCounted) {
          m.stats.onTarget[b.shotTeam]++;
          b.shotCounted = true;
        }
        const catchIt = sp < 21 && m.rng.chance(0.35 + gk.attrs.gk * 4e-3 - (diving ? 0.25 : 0));
        if (catchIt && m.inOwnArea(defTeam, gk.x, gk.z, 0.5)) {
          m.emit({ k: "save", p: gk.i, catch: 1 });
          m.gainPossession(gk, true);
          return;
        }
        m.emit({ k: "save", p: gk.i });
        const out = -sgn;
        const side = Math.sign(b.z - gk.z) || (m.rng.chance(0.5) ? 1 : -1);
        b.vx = out * sp * (m.rng.chance(0.35) ? -0.12 : 0.15 + m.rng.float() * 0.2);
        b.vz = side * sp * (0.25 + m.rng.float() * 0.25);
        b.vy = 1.5 + m.rng.float() * 3;
        b.lastTouch = gk.i;
        b.lastTeam = defTeam;
        b.kickKind = "save";
        b.passTarget = -1;
        gk.kickCd = 0.5;
      }
    }
  }
  penaltyDive() {
    const m = this.m;
    const b = m.ball;
    const defTeam = other2(b.lastTeam === 0 ? 0 : 1);
    const gk = m.gk(defTeam);
    const gx = m.ownGoalX(defTeam);
    const sgn = Math.sign(gx);
    const pred = predictBall(b, 1.2, 1 / 60);
    const atLine = pred.find((q) => (q.x - gx) * sgn >= -0.3) ?? pred[pred.length - 1];
    const trueSide = Math.abs(atLine.z) < 0.9 ? 0 : Math.sign(atLine.z);
    let guess;
    const h = m.humans[defTeam];
    if (m.isHumanCtrl(gk) && Math.hypot(h.cur[0], h.cur[1]) > 0.4) {
      guess = Math.abs(h.cur[1]) > 0.35 ? Math.sign(h.cur[1]) : 0;
    } else {
      const skill = 0.3 + gk.attrs.gk * 2e-3;
      guess = m.rng.chance(skill) ? trueSide : m.rng.pick([-1, 0, 1]);
    }
    plan: {
      if (guess === 0) {
        gk.tx = gk.x;
        gk.tz = 0;
        break plan;
      }
      gk.diveX = 0;
      gk.diveZ = guess * 5.5;
      m.setAnim(gk, Anim.Dive, 1.1, 1.1);
      gk.jumpY = clamp2(atLine.y - 0.5, 0, 1.4);
    }
    this.shotPlan.set(gk.i, { kick: b.kickId, t0: m.tick, planned: true });
  }
  // ================= Balón parado =================
  kickoffPosition(p, kickTeam) {
    const m = this.m;
    const slot = m.rosters[p.team].slots[p.slot];
    const dirA = m.attackDir(p.team);
    let d = slot.role === "GK" ? 0.03 : Math.min(slot.d * 0.85, 0.46);
    if (p.team === kickTeam && slot.role === "FW") d = 0.48;
    let x = (d * PITCH.length - PITCH.halfL) * dirA;
    let z = slot.l * 0.85 * PITCH.halfW * dirA;
    if (p.team !== kickTeam || slot.role !== "FW") {
      const r = Math.hypot(x, z);
      if (r < CENTER_RADIUS + 0.6) {
        const k2 = (CENTER_RADIUS + 0.6) / (r || 1);
        x *= k2;
        z *= k2;
        if (x * dirA > -0.5) x = -dirA * 0.5;
      }
    }
    return { x, z };
  }
  arrangeSetPiece(kind, team, x, z, taker) {
    const m = this.m;
    const att = team;
    const def = other2(team);
    const gxAtt = m.oppGoalX(att);
    const sA = Math.sign(gxAtt);
    const pos = /* @__PURE__ */ new Map();
    for (const p of m.players) {
      if (p === taker) continue;
      const bp = p.role === "GK" ? this.gkHome(p) : this.basePos(p, x, z, p.team === att ? "att" : "def");
      pos.set(p.i, bp);
    }
    const byShooting = (t) => m.teamPlayers(t).filter((p) => p !== taker && p.role !== "GK").sort((a, c) => c.attrs.sho + c.attrs.phy - (a.attrs.sho + a.attrs.phy));
    const setSpots = (players, spots) => {
      players.slice(0, spots.length).forEach((p, i) => pos.set(p.i, { x: gxAtt - sA * spots[i][0], z: spots[i][1] }));
    };
    const zSide = Math.sign(z) || 1;
    if (kind === "corner" || kind === "freekick" && Math.abs(gxAtt - x) < 32) {
      const attackers = byShooting(att);
      setSpots(attackers, [
        [5.5, zSide * 2.5],
        [7, -zSide * 3.5],
        [11, 0.8],
        [9, -zSide * 7],
        [16, zSide * 4]
      ]);
      const defenders = m.teamPlayers(def).filter((p) => p.role !== "GK").sort((a, c) => c.attrs.def - a.attrs.def);
      attackers.slice(0, 5).forEach((a, i) => {
        const dpl = defenders[i];
        if (!dpl) return;
        const ap = pos.get(a.i);
        pos.set(dpl.i, { x: ap.x - sA * 0.9, z: ap.z + (ap.z > 0 ? -0.4 : 0.4) });
      });
      const zonal = [
        [4, -1.5],
        [4, 1.5],
        [6, zSide * 5]
      ];
      defenders.slice(5, 8).forEach((dpl, i) => pos.set(dpl.i, { x: gxAtt - sA * zonal[i][0], z: zonal[i][1] }));
      if (kind === "freekick") {
        const gl = dist(x, z, gxAtt, 0) || 1;
        const ux = (gxAtt - x) / gl;
        const uz = (0 - z) / gl;
        const nWall = gl < 22 ? 4 : gl < 28 ? 3 : 2;
        const wall = defenders.slice(-nWall);
        wall.forEach((w, i) => {
          const off = (i - (nWall - 1) / 2) * 0.7 + 0.35;
          pos.set(w.i, { x: x + ux * 9.15 - uz * off, z: z + uz * 9.15 + ux * off });
        });
      }
    } else if (kind === "penalty") {
      const spotX = gxAtt - sA * PENALTY_SPOT;
      let ia = 0;
      let id = 0;
      for (const p of m.players) {
        if (p === taker || p.role === "GK") continue;
        const k2 = p.team === att ? ia++ : id++;
        const row = k2 % 5;
        const zz = (row - 2) * 4.5 + (p.team === att ? 1 : -1);
        pos.set(p.i, { x: gxAtt - sA * (AREA.depth + 2 + (k2 >= 5 ? 3 : 0)), z: clamp2(zz, -18, 18) });
      }
      void spotX;
    }
    for (const t of [0, 1]) {
      const g = m.gk(t);
      if (g === taker) continue;
      const home = this.gkHome(g);
      if (kind === "penalty" && t === def) home.x = m.ownGoalX(t) - Math.sign(m.ownGoalX(t)) * 0.2;
      if (kind === "penalty" && t === def) home.z = 0;
      pos.set(g.i, home);
    }
    const minD = kind === "throwin" ? 2 : CENTER_RADIUS;
    for (const p of m.teamPlayers(def)) {
      const q = pos.get(p.i);
      if (!q) continue;
      const d = dist(q.x, q.z, x, z);
      if (d < minD && !(kind === "freekick" && Math.abs(d - 9.15) < 0.6)) {
        const k2 = (minD + 0.2) / (d || 1);
        q.x = x + (q.x - x) * k2;
        q.z = z + (q.z - z) * k2;
      }
      if (kind === "goalkick" && m.inOwnArea(att, q.x, q.z, 1)) {
        q.x = m.ownGoalX(att) - Math.sign(m.ownGoalX(att)) * (AREA.depth + 2);
      }
    }
    for (const p of m.players) {
      if (p === taker) continue;
      const q = pos.get(p.i);
      q.x = clamp2(q.x, -PITCH.halfL + 0.5, PITCH.halfL - 0.5);
      q.z = clamp2(q.z, -PITCH.halfW + 0.5, PITCH.halfW - 0.5);
      p.tx = q.x;
      p.tz = q.z;
      p.tSprint = false;
      p.tFace = false;
      if (kind !== "throwin") {
        p.x = q.x;
        p.z = q.z;
        p.vx = p.vz = 0;
        p.rot = Math.atan2(z - p.z, x - p.x);
      }
    }
  }
  gkHome(g) {
    const gx = this.m.ownGoalX(g.team);
    return { x: gx - Math.sign(gx) * 1.2, z: 0 };
  }
  updateRestart(_dt) {
    const m = this.m;
    const r = m.restart;
    if (!r) return;
    const taker = m.players[r.taker];
    if (r.kind === "throwin" && m.tick % 6 === 0) {
      for (const team of [0, 1]) {
        for (const p of m.teamPlayers(team)) {
          if (p === taker || m.isHumanCtrl(p) || p.role === "GK") continue;
          const bp = this.basePos(p, r.x, r.z, team === r.team ? "att" : "def");
          p.tx = bp.x;
          p.tz = bp.z;
          if (team === r.team && dist(p.x, p.z, r.x, r.z) < 18) {
            p.tx = lerp(p.tx, r.x, 0.35);
            p.tz = lerp(p.tz, r.z * 0.7, 0.5);
          }
          if (team !== r.team && dist(p.tx, p.tz, r.x, r.z) < 2.5) p.tz -= Math.sign(r.z) * 2.5;
        }
      }
    }
    const humanTaker = m.isHumanCtrl(taker);
    const wait = humanTaker ? 12 : 1.4 + m.rng.float() * 0.4;
    if (r.t < wait) return;
    const gx = m.oppGoalX(taker.team);
    const dirA = m.attackDir(taker.team);
    switch (r.kind) {
      case "penalty": {
        const zAim = m.rng.pick([-1, 1, 0.3, -0.3]) * 2.6;
        const a = Math.atan2(zAim - r.z, gx - r.x);
        executeButton(m, taker, "square", 0.65, Math.cos(a), Math.sin(a), false, false);
        break;
      }
      case "freekick": {
        const dGoal = Math.hypot(gx - r.x, r.z);
        if (dGoal < 28 && Math.abs(r.z) < 20) {
          const a = Math.atan2(-r.z + m.rng.range(-2.5, 2.5), gx - r.x);
          executeButton(m, taker, "square", 0.6, Math.cos(a), Math.sin(a), true, false);
        } else if (r.x * dirA > 15) executeButton(m, taker, "circle", 0.7, dirA, -Math.sign(r.z) * 0.5, false, false);
        else this.restartPass(taker, "cross");
        break;
      }
      case "corner":
        executeButton(m, taker, "circle", 0.7, 0, -Math.sign(r.z), false, false);
        break;
      case "goalkick":
        if (m.rng.chance(0.5)) this.restartPass(taker, "cross");
        else executeButton(m, taker, "circle", 0.85, dirA, m.rng.range(-0.5, 0.5), false, false);
        break;
      case "throwin":
        this.restartPass(taker, "cross");
        break;
      default:
        executeButton(m, taker, "cross", 0.4, -dirA, 0.3, false, false);
    }
  }
  restartPass(taker, btn) {
    const m = this.m;
    let best = null;
    let bs = -1e9;
    for (const t of m.teamPlayers(taker.team)) {
      if (t === taker) continue;
      const d = dist(t.x, t.z, taker.x, taker.z);
      if (d < 5 || d > 30) continue;
      const s = this.openness(t) - d * 0.12 + (t.x - taker.x) * m.attackDir(taker.team) * 0.05;
      if (s > bs) {
        bs = s;
        best = t;
      }
    }
    const tx = best ? best.x - taker.x : m.attackDir(taker.team);
    const tz = best ? best.z - taker.z : 0;
    executeButton(m, taker, btn, 0.5, tx, tz, false, false);
  }
  // ================= Celebración =================
  onGoal(team, scorer) {
    this.celebrate = { team, scorer };
  }
  updateCelebration() {
    const m = this.m;
    const c = this.celebrate;
    for (const p of m.players) {
      p.tSprint = false;
      p.tFace = false;
      if (c && p.team === c.team && c.scorer) {
        if (p === c.scorer) {
          p.tx = clamp2(p.x + Math.sign(p.x || 1) * 4, -PITCH.halfL + 2, PITCH.halfL - 2);
          p.tz = clamp2(p.z + (p.z > 0 ? 1 : -1) * 6, -PITCH.halfW + 1, PITCH.halfW - 1);
          p.tSprint = true;
        } else if (p.role !== "GK" && dist(p.x, p.z, c.scorer.x, c.scorer.z) < 30) {
          p.tx = c.scorer.x + Math.cos(p.i) * 1.6;
          p.tz = c.scorer.z + Math.sin(p.i) * 1.6;
          p.tSprint = true;
        } else {
          p.tx = p.x;
          p.tz = p.z;
        }
      } else {
        const bp = this.kickoffPosition(p, c ? other2(c.team) : 0);
        p.tx = lerp(p.x, bp.x, 0.2);
        p.tz = lerp(p.z, bp.z, 0.2);
      }
    }
  }
};

// server/MatchManager.ts
var DIFF = {
  facil: { react: 0.3, gk: -0.1, press: 0.65, mark: 0.6, tackle: -0.08, err: 1.35, intercept: 0.75 },
  normal: { react: 0.21, gk: -0.03, press: 0.85, mark: 0.8, tackle: 0, err: 1.1, intercept: 0.9 },
  dificil: { react: 0.15, gk: 0.03, press: 1, mark: 0.92, tackle: 0.05, err: 0.92, intercept: 1 },
  leyenda: { react: 0.1, gk: 0.08, press: 1.12, mark: 1, tackle: 0.08, err: 0.8, intercept: 1.1 }
};
var LOOP_ANIMS = /* @__PURE__ */ new Set([Anim.Idle, Anim.Move, Anim.Jockey, Anim.Shield, Anim.GkHold, Anim.Celebrate]);
var Match = class {
  rosters;
  kits;
  cfg;
  diff;
  rng;
  players = [];
  ball;
  humans;
  tick = 0;
  clock = 0;
  // segundos de juego (0..5400)
  half = 1;
  score = [0, 0];
  phase = "intro";
  phaseT = 0;
  prevPhase = "play";
  restart = null;
  firstKickoff = 0;
  lastConceded = 0;
  outT = -1;
  pendingRestart = null;
  events = [];
  stats;
  scorers = [];
  mentality = [0, 0];
  highPress = [false, false];
  teamPress = [false, false];
  gkRush = [false, false];
  offside = null;
  pause = null;
  over = false;
  result = null;
  possT = [0, 0];
  controller;
  ai;
  clockRate;
  testNoGk = false;
  constructor(cfg) {
    this.cfg = cfg;
    this.diff = DIFF[cfg.difficulty] ?? DIFF.normal;
    this.rng = new Rng(cfg.seed ?? Date.now() & 4294967295);
    this.rosters = [getRoster(cfg.home), getRoster(cfg.away)];
    this.kits = resolveKits(cfg.home, cfg.homeKit, cfg.away, cfg.awayKit);
    this.clockRate = 5400 / (Math.max(1, cfg.duration) * 60);
    this.ball = {
      ...newBall(),
      owner: -1,
      held: false,
      lastTouch: -1,
      lastTeam: -1,
      kickId: 0,
      kickKind: null,
      kickBy: -1,
      passTarget: -1,
      passTeam: -1,
      shotTeam: -1,
      shotCounted: false,
      prevX: 0,
      dribblePhase: 0
    };
    const z2 = () => [0, 0];
    this.stats = {
      shots: z2(),
      onTarget: z2(),
      possession: [50, 50],
      passes: z2(),
      passesOk: z2(),
      fouls: z2(),
      corners: z2(),
      offsides: z2(),
      saves: z2(),
      tackles: z2()
    };
    for (const t of [0, 1]) {
      this.rosters[t].starters.forEach((rp, slot) => {
        this.players.push({
          i: this.players.length,
          team: t,
          slot,
          role: rp.role,
          pos: rp.pos,
          num: rp.num,
          name: rp.name,
          short: rp.short,
          attrs: rp.attrs,
          x: 0,
          z: 0,
          vx: 0,
          vz: 0,
          rot: 0,
          stamina: 1,
          anim: Anim.Idle,
          animT: 0,
          animDur: 0,
          lock: 0,
          kickCd: 0,
          tackleCd: 0,
          slideX: 0,
          slideZ: 0,
          diveX: 0,
          diveZ: 0,
          jumpY: 0,
          mode: MODE_NORMAL,
          tx: 0,
          tz: 0,
          tSprint: false,
          tFaceX: 0,
          tFaceZ: 0,
          tFace: false,
          aiRole: "",
          runT: 0,
          pending: null,
          savedKick: -1,
          slideDone: false,
          spinT: 0,
          unbalT: 0
        });
      });
    }
    const mkHuman = (name) => ({
      present: !!name,
      connected: !!name,
      name: name ?? "CPU",
      ctrl: -1,
      queue: [],
      cur: [0, 0, 0],
      ack: 0,
      prefs: { pass: "asistido", shot: "semi", autoSwitch: true },
      pressCtx: {},
      idleT: 0,
      farT: 0,
      pausesLeft: 3,
      lastSwitchT: 0
    });
    this.humans = [mkHuman(cfg.humanNames[0]), mkHuman(cfg.humanNames[1])];
    this.controller = new PlayerController(this);
    this.ai = new AIController(this);
    this.firstKickoff = this.rng.chance(0.5) ? 0 : 1;
    setupKickoff(this, this.firstKickoff);
    this.phase = "intro";
  }
  // ---------- Utilidades de geometría del partido ----------
  attackDir(team) {
    const base = team === 0 ? 1 : -1;
    return this.half === 1 ? base : -base;
  }
  oppGoalX(team) {
    return this.attackDir(team) * PITCH.halfL;
  }
  ownGoalX(team) {
    return -this.attackDir(team) * PITCH.halfL;
  }
  teamPlayers(team) {
    return team === 0 ? this.players.slice(0, 11) : this.players.slice(11, 22);
  }
  gk(team) {
    return this.players[team * 11];
  }
  inOwnArea(team, x, z, margin = 0) {
    const gx = this.ownGoalX(team);
    return Math.abs(z) < AREA.halfW + margin && Math.abs(x - gx) < AREA.depth + margin && Math.sign(x) === Math.sign(gx);
  }
  possessionTeam() {
    if (this.ball.owner >= 0) return this.players[this.ball.owner].team;
    return -1;
  }
  /** Equipo que "tiene" el balón incluyendo pases en vuelo hacia un compañero. */
  attackingTeam() {
    if (this.ball.owner >= 0) return this.players[this.ball.owner].team;
    if (this.ball.passTarget >= 0) return this.players[this.ball.passTarget].team;
    return -1;
  }
  /** El balón está en juego (no hay una parada pendiente). */
  get live() {
    return this.phase === "play" && this.outT < 0;
  }
  isHumanCtrl(p) {
    const h = this.humans[p.team];
    return h.present && h.connected && h.ctrl === p.i;
  }
  emit(e) {
    this.events.push(e);
  }
  setAnim(p, anim, dur, lock = 0) {
    p.anim = anim;
    p.animT = 0;
    p.animDur = dur;
    if (lock > 0) p.lock = Math.max(p.lock, lock);
  }
  get minute() {
    return Math.floor(this.clock / 60) + 1;
  }
  // ---------- Bucle principal ----------
  step() {
    this.tick++;
    if (this.phase === "paused") {
      this.stepPause();
      return;
    }
    this.phaseT += DT;
    this.controller.consumeInputs();
    switch (this.phase) {
      case "intro":
        if (this.phaseT > 2.5) {
          this.phase = "restart";
          this.phaseT = 0;
          this.emit({ k: "whistle", n: 1 });
        }
        break;
      case "goal":
        if (this.phaseT > 3.6) setupKickoff(this, this.lastConceded);
        break;
      case "halftime":
        if (this.phaseT > 4.5) startSecondHalf(this);
        break;
      case "fulltime":
        if (this.phaseT > 2 && !this.over) this.finish("time");
        break;
    }
    if (this.phase === "restart" && this.restart) this.restart.t += DT;
    this.controller.update(DT);
    this.ai.update(DT);
    this.movePlayers(DT);
    this.updateBall(DT);
    if (this.live) checkSlides(this);
    if (this.live) checkBall(this);
    if (this.outT >= 0) {
      this.outT -= DT;
      if (this.outT < 0 && this.pendingRestart) {
        const r = this.pendingRestart;
        this.pendingRestart = null;
        beginRestart(this, r.kind, r.team, r.x, r.z);
      }
    }
    if (this.phase === "play" || this.phase === "restart" && this.restart?.kind !== "kickoff") {
      this.clock += DT * this.clockRate;
      checkClock(this);
    }
    const pt = this.possessionTeam();
    if (pt >= 0 && this.phase === "play") this.possT[pt] += DT;
  }
  stepPause() {
    if (!this.pause) {
      this.phase = this.prevPhase;
      return;
    }
    this.pause.left -= DT;
    if (this.pause.left <= 0) {
      if (this.pause.reason === "disconnect") {
        const team = this.pause.team;
        this.pause = null;
        this.phase = this.prevPhase;
        this.finish("forfeit", team);
      } else this.resume();
    }
  }
  requestPause(team) {
    if (this.phase === "paused" || this.phase === "fulltime" || this.over) return false;
    const h = this.humans[team];
    if (h.pausesLeft <= 0) {
      this.emit({ k: "msg", txt: `${h.name} no tiene m\xE1s pausas` });
      return false;
    }
    h.pausesLeft--;
    this.prevPhase = this.phase;
    this.phase = "paused";
    this.pause = { by: h.name, reason: "user", left: 90, team };
    this.emit({ k: "pause", by: h.name, active: 1, reason: "user", left: 90 });
    return true;
  }
  disconnectPause(team) {
    if (this.over || this.phase === "fulltime") return;
    if (this.phase !== "paused") this.prevPhase = this.phase;
    this.phase = "paused";
    this.pause = { by: this.humans[team].name, reason: "disconnect", left: 30, team };
    this.emit({ k: "pause", by: this.humans[team].name, active: 1, reason: "disconnect", left: 30 });
  }
  resume() {
    if (this.phase !== "paused") return;
    if (this.pause?.reason === "disconnect" && this.humans.some((h) => h.present && !h.connected)) return;
    this.pause = null;
    this.phase = this.prevPhase;
    this.emit({ k: "pause", by: "", active: 0 });
    this.emit({ k: "whistle", n: 1 });
  }
  finish(reason, forfeitBy) {
    if (this.over) return;
    this.over = true;
    if (reason === "forfeit" && forfeitBy !== void 0) {
      const w = forfeitBy === 0 ? 1 : 0;
      if (this.score[w] <= this.score[forfeitBy]) this.score[w] = this.score[forfeitBy] + 3;
    }
    this.phase = "fulltime";
    const tot = this.possT[0] + this.possT[1] || 1;
    this.stats.possession = [Math.round(this.possT[0] / tot * 100), 100 - Math.round(this.possT[0] / tot * 100)];
    this.result = { score: [...this.score], scorers: this.scorers, stats: this.stats, reason, forfeitBy };
  }
  // ---------- Movimiento ----------
  movePlayers(dt) {
    const frozen = this.phase === "intro" || this.phase === "halftime";
    const taker = this.phase === "restart" && this.restart ? this.restart.taker : -1;
    for (const p of this.players) {
      p.animT += dt;
      p.lock = Math.max(0, p.lock - dt);
      p.kickCd = Math.max(0, p.kickCd - dt);
      p.tackleCd = Math.max(0, p.tackleCd - dt);
      p.spinT = Math.max(0, p.spinT - dt);
      p.unbalT = Math.max(0, p.unbalT - dt);
      if (p.jumpY > 0 || p.anim === Anim.Header) {
        const t = p.animT;
        p.jumpY = p.anim === Anim.Header && t < 0.5 ? Math.max(0, Math.sin(t / 0.5 * Math.PI) * 0.55) : 0;
      }
      if (!LOOP_ANIMS.has(p.anim) && p.animT >= p.animDur) {
        if (p.anim === Anim.Fall) this.setAnim(p, Anim.GetUp, 0.75, 0.75);
        else if (p.anim === Anim.Dive) this.setAnim(p, Anim.GetUp, 0.6, 0.6);
        else p.anim = Anim.Idle;
      }
      if (frozen || p.i === taker || this.phase === "restart" && this.isHumanCtrl(p)) {
        p.vx = 0;
        p.vz = 0;
        if (p.i === taker) this.controller.aimTaker(p);
        if (LOOP_ANIMS.has(p.anim) && p.anim !== Anim.Celebrate) p.anim = Anim.Idle;
        continue;
      }
      const speedNow = Math.hypot(p.vx, p.vz);
      if (speedNow > 6.2) p.stamina = Math.max(0, p.stamina - dt * (0.05 - p.attrs.phy * 22e-5));
      else p.stamina = Math.min(1, p.stamina + dt * (speedNow < 3 ? 0.03 : 0.012));
      if (p.lock > 0) {
        if (p.anim === Anim.Slide) {
          const s = Math.max(0, 7.5 - p.animT * 9);
          p.vx = p.slideX * s;
          p.vz = p.slideZ * s;
        } else if (p.anim === Anim.Spin || p.anim === Anim.Roll || p.anim === Anim.StepOver) {
        } else if (p.anim === Anim.Dive && p.animT < 0.45) {
          p.vx = p.diveX;
          p.vz = p.diveZ;
        } else {
          p.vx *= Math.max(0, 1 - dt * 8);
          p.vz *= Math.max(0, 1 - dt * 8);
        }
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        continue;
      }
      let dx = 0;
      let dz = 0;
      let mag = 0;
      let sprint = false;
      let mode = MODE_NORMAL;
      let faceX;
      let faceZ;
      const owner = this.ball.owner === p.i;
      if (this.isHumanCtrl(p) && this.phase === "play") {
        const d = this.controller.desired(p);
        dx = d.dx;
        dz = d.dz;
        mag = d.mag;
        sprint = d.sprint;
        mode = d.mode;
        faceX = d.faceX;
        faceZ = d.faceZ;
      } else {
        const ddx = p.tx - p.x;
        const ddz = p.tz - p.z;
        const d = Math.hypot(ddx, ddz);
        if (d > 0.25) {
          dx = ddx / d;
          dz = ddz / d;
          mag = clamp2(d / 2.2, 0.3, 1);
        }
        sprint = p.tSprint && d > 2.5;
        if (owner) mode = MODE_DRIBBLE;
        if (p.tFace) {
          faceX = p.tFaceX;
          faceZ = p.tFaceZ;
          if (!owner) mode = 2;
          if (owner) mode = MODE_SHIELD;
        }
      }
      if (owner && mode === MODE_NORMAL) mode = MODE_DRIBBLE;
      p.mode = mode;
      if (p.unbalT > 0) {
        mag *= 0.35;
        sprint = false;
      }
      if (this.ball.held && owner) {
        mag = Math.min(mag, 0.5);
        sprint = false;
      }
      stepMove(p, dx, dz, mag, p.attrs.pac, p.stamina, sprint, mode, dt, faceX, faceZ);
      if (this.ball.held && owner) {
        const gx = this.ownGoalX(p.team);
        const maxX = AREA.depth - 0.6;
        if (Math.abs(p.x - gx) > maxX) p.x = gx + Math.sign(p.x - gx) * maxX;
        if (Math.abs(p.z) > AREA.halfW - 0.6) p.z = Math.sign(p.z) * (AREA.halfW - 0.6);
      }
      if (LOOP_ANIMS.has(p.anim) && p.anim !== Anim.Celebrate) {
        const sp = Math.hypot(p.vx, p.vz);
        if (owner && this.ball.held) p.anim = Anim.GkHold;
        else if (mode === 2 && sp < 3.6) p.anim = Anim.Jockey;
        else if (mode === MODE_SHIELD) p.anim = Anim.Shield;
        else p.anim = sp > 0.3 ? Anim.Move : Anim.Idle;
      }
    }
    if (!frozen) this.separatePlayers();
  }
  separatePlayers() {
    const ps = this.players;
    const minD = PLAYER_R * 2;
    for (let a = 0; a < ps.length; a++) {
      const A = ps[a];
      for (let b = a + 1; b < ps.length; b++) {
        const B = ps[b];
        const dx = B.x - A.x;
        const dz = B.z - A.z;
        if (Math.abs(dx) > minD || Math.abs(dz) > minD) continue;
        const d = Math.hypot(dx, dz);
        if (d >= minD || d < 1e-5) continue;
        const pen = (minD - d) / 2;
        const nx = dx / d;
        const nz = dz / d;
        const wa = 0.5 + (B.attrs.phy - A.attrs.phy) * 4e-3;
        const wb = 1 - wa;
        A.x -= nx * pen * 2 * wa;
        A.z -= nz * pen * 2 * wa;
        B.x += nx * pen * 2 * wb;
        B.z += nz * pen * 2 * wb;
        if (this.phase === "play" && A.team !== B.team && this.ball.owner >= 0 && !this.ball.held) {
          const owner = this.ball.owner === A.i ? A : this.ball.owner === B.i ? B : null;
          if (owner) {
            const other3 = owner === A ? B : A;
            const rel = Math.hypot(other3.vx - owner.vx, other3.vz - owner.vz);
            if (rel > 4.5 && owner.mode !== MODE_SHIELD && this.rng.chance(0.04 + (other3.attrs.phy - owner.attrs.phy) * 2e-3)) {
              looseBall(this, owner, other3, 3.5);
            }
          }
        }
      }
    }
  }
  // ---------- Balón ----------
  updateBall(dt) {
    const b = this.ball;
    b.prevX = b.x;
    if (b.owner >= 0) {
      const p = this.players[b.owner];
      if (this.phase === "restart" && this.restart) {
        if (this.restart.kind === "throwin") {
          b.x = p.x + Math.cos(p.rot) * 0.1;
          b.z = p.z + Math.sin(p.rot) * 0.1;
          b.y = 2.1;
        } else {
          b.x = this.restart.x;
          b.z = this.restart.z;
          b.y = BALL_R;
        }
        b.vx = b.vy = b.vz = 0;
        return;
      }
      if ((p.anim === Anim.Fall || p.anim === Anim.Stumble) && !b.held) {
        looseBall(this, p, null, 1.5);
      } else if (b.held) {
        b.x = p.x + Math.cos(p.rot) * 0.32;
        b.z = p.z + Math.sin(p.rot) * 0.32;
        b.y = 1.05;
        b.vx = p.vx;
        b.vz = p.vz;
        b.vy = 0;
        return;
      } else {
        const sp = Math.hypot(p.vx, p.vz);
        b.dribblePhase += dt * (1.4 + sp * 0.32);
        const touch = b.dribblePhase % 1;
        let ax = Math.cos(p.rot);
        let az = Math.sin(p.rot);
        let ahead = 0.42 + sp * 0.05 + touch * sp * 0.035;
        if (p.mode === MODE_SHIELD) {
          const opp = this.nearestOpponent(p);
          if (opp) {
            const d = dist(p.x, p.z, opp.x, opp.z) || 1;
            ax = (p.x - opp.x) / d;
            az = (p.z - opp.z) / d;
            ahead = 0.45;
          }
        }
        const tx = p.x + ax * ahead;
        const tz = p.z + az * ahead;
        b.vx = p.vx + (tx - b.x) * 12;
        b.vz = p.vz + (tz - b.z) * 12;
        b.x = tx;
        b.z = tz;
        b.y = BALL_R;
        b.vy = 0;
        b.wx = b.wy = b.wz = 0;
        return;
      }
    }
    const ev = stepBall(b, dt);
    if (ev === "post" || ev === "bar") this.emit({ k: ev });
    else if (ev === "net" && this.phase === "goal" && this.phaseT < 0.5) this.emit({ k: "net" });
    if (!this.live) return;
    this.ai.checkSaves();
    if (b.owner >= 0) return;
    this.checkBallControl();
  }
  nearestOpponent(p) {
    let best = null;
    let bd = 1e9;
    for (const o of this.players) {
      if (o.team === p.team) continue;
      const d = dist(o.x, o.z, p.x, p.z);
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
    return best;
  }
  checkBallControl() {
    const b = this.ball;
    if (b.y > 2.9) return;
    let best = null;
    let bestD = 1e9;
    let bestHeader = false;
    for (const p of this.players) {
      if (p.kickCd > 0) continue;
      if (p.lock > 0) continue;
      if (p.role === "GK" && b.kickKind === "shot" && p.savedKick === b.kickId) continue;
      const d = dist(p.x, p.z, b.x, b.z);
      if (d > 1.3) continue;
      const gkHands = p.role === "GK" && this.inOwnArea(p.team, p.x, p.z) && !this.testNoGk;
      const reach = gkHands ? 1.05 : 0.5 + p.attrs.dri * 35e-4;
      const maxY = gkHands ? 2.5 : 0.95;
      let ok = d < reach && b.y < maxY;
      let header = false;
      if (!ok && !gkHands && !p.pending && d < reach + 0.1 && b.y >= 0.95 && b.y < 1.65) {
        const rel = Math.hypot(b.vx - p.vx, b.vy, b.vz - p.vz);
        if (rel < 13) {
          b.vx = b.vx * 0.15 + p.vx * 0.6;
          b.vz = b.vz * 0.15 + p.vz * 0.6;
          b.vy = Math.min(b.vy, -0.5);
          continue;
        }
      }
      if (!ok && p.pending && d < 0.95 && b.y >= 0.95 && b.y < 2.35) {
        ok = true;
        header = true;
      }
      if (ok && d < bestD) {
        best = p;
        bestD = d;
        bestHeader = header;
      }
    }
    if (best) this.handleTouch(best, bestHeader);
  }
  handleTouch(p, header) {
    const b = this.ball;
    const relV = Math.hypot(b.vx - p.vx, b.vy, b.vz - p.vz);
    const gkHands = p.role === "GK" && this.inOwnArea(p.team, p.x, p.z) && !this.testNoGk;
    if (p.pending && !gkHands) {
      const pa = p.pending;
      p.pending = null;
      onTouch(this, p);
      if (this.phase !== "play") return;
      executeButton(this, p, pa.btn, pa.power, pa.dx, pa.dz, pa.finesse, true, header, !!pa.l1);
      return;
    }
    if (gkHands) {
      if (b.lastTeam !== p.team && b.kickKind === "shot" && b.shotTeam !== p.team) {
        this.stats.saves[p.team]++;
        if (!b.shotCounted && b.shotTeam >= 0) {
          this.stats.onTarget[b.shotTeam]++;
          b.shotCounted = true;
        }
        this.emit({ k: "save", p: p.i, catch: 1 });
      }
      onTouch(this, p);
      if (this.phase !== "play") return;
      this.gainPossession(p, true);
      return;
    }
    const maxCtrl = 8.5 + p.attrs.dri * 0.12;
    onTouch(this, p);
    if (this.phase !== "play") return;
    if (relV < maxCtrl) {
      const heavy = clamp2((relV / maxCtrl - 0.55) * 0.8, 0, 0.35) * (1.25 - p.attrs.dri / 100);
      if (this.rng.chance(heavy)) {
        const sp = 2.5 + relV * 0.22;
        b.vx = Math.cos(p.rot) * sp + this.rng.range(-1, 1);
        b.vz = Math.sin(p.rot) * sp + this.rng.range(-1, 1);
        b.vy = 0.5;
        b.lastTouch = p.i;
        b.lastTeam = p.team;
        b.kickKind = "touch";
        b.passTarget = -1;
        p.kickCd = 0.18;
        return;
      }
      this.gainPossession(p, false);
    } else {
      const d = dist(p.x, p.z, b.x, b.z) || 1;
      const nx = (b.x - p.x) / d;
      const nz = (b.z - p.z) / d;
      const vn = b.vx * nx + b.vz * nz;
      if (vn < 0) {
        b.vx -= 1.4 * vn * nx;
        b.vz -= 1.4 * vn * nz;
      }
      b.vx = b.vx * 0.38 + this.rng.range(-1.5, 1.5);
      b.vz = b.vz * 0.38 + this.rng.range(-1.5, 1.5);
      b.vy = Math.abs(b.vy) * 0.3 + this.rng.range(0, 1.5);
      b.lastTouch = p.i;
      b.lastTeam = p.team;
      b.kickKind = "deflect";
      b.passTarget = -1;
      p.kickCd = 0.3;
    }
  }
  gainPossession(p, held) {
    const b = this.ball;
    const prevTeam = b.lastTeam;
    if (b.passTeam === p.team) this.stats.passesOk[p.team]++;
    b.passTeam = -1;
    b.owner = p.i;
    b.held = held;
    b.lastTouch = p.i;
    b.lastTeam = p.team;
    b.passTarget = -1;
    b.kickKind = null;
    b.dribblePhase = 0;
    b.vx = p.vx;
    b.vz = p.vz;
    b.vy = 0;
    if (held) {
      b.y = 1.05;
      this.setAnim(p, Anim.GkHold, 0, 0);
    }
    this.controller.onPossession(p, prevTeam);
  }
  // ---------- Sincronización ----------
  buildSnapshot() {
    const r2 = (v) => Math.round(v * 100) / 100;
    const r1 = (v) => Math.round(v * 10) / 10;
    const p = new Array(this.players.length * PSTRIDE);
    let o = 0;
    for (const pl of this.players) {
      p[o++] = r2(pl.x);
      p[o++] = r2(pl.z);
      p[o++] = r1(pl.vx);
      p[o++] = r1(pl.vz);
      p[o++] = r2(pl.rot);
      p[o++] = pl.anim;
      p[o++] = r2(pl.animT);
      p[o++] = Math.round(pl.stamina * 100);
    }
    const b = this.ball;
    const snap = {
      t: "s",
      k: this.tick,
      ph: this.phase,
      clk: Math.floor(this.clock),
      sc: [this.score[0], this.score[1]],
      h: this.half,
      dir: this.attackDir(0),
      b: [r2(b.x), r2(b.y), r2(b.z), r1(b.vx), r1(b.vy), r1(b.vz), b.owner],
      p,
      c: [this.humans[0].ctrl, this.humans[1].ctrl]
    };
    if (this.restart && this.phase === "restart") {
      snap.rk = this.restart.kind;
      snap.rt = this.restart.team;
    }
    const tot = this.possT[0] + this.possT[1];
    if (tot > 0) {
      const a = Math.round(this.possT[0] / tot * 100);
      snap.ps = [a, 100 - a];
    }
    if (this.pause) snap.pz = Math.ceil(this.pause.left);
    if (this.events.length) {
      snap.ev = this.events;
      this.events = [];
    }
    return snap;
  }
  initFor(team) {
    const mk = (t) => {
      const r = this.rosters[t];
      return {
        id: r.team.id,
        name: r.team.name,
        short: r.team.short,
        kit: t === 0 ? this.kits.home : this.kits.away,
        gkKit: t === 0 ? this.kits.homeGk : this.kits.awayGk,
        formation: r.team.formation,
        players: r.starters.map((s) => ({ name: s.name, short: s.short, num: s.num, pos: s.pos, role: s.role, attrs: s.attrs })),
        human: this.humans[t].name
      };
    };
    return {
      teams: [mk(0), mk(1)],
      yourTeam: team,
      stadium: this.cfg.stadium,
      duration: this.cfg.duration,
      difficulty: this.cfg.difficulty,
      tick: this.tick
    };
  }
  setPrefs(team, prefs) {
    Object.assign(this.humans[team].prefs, prefs);
  }
};

// server/Room.ts
var ASSISTS = ["manual", "semi", "asistido"];
var cleanName = (n) => (typeof n === "string" ? n : "").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 18) || "Jugador";
var Room = class {
  constructor(code, isPublic, onEmpty, testHooks) {
    this.code = code;
    this.isPublic = isPublic;
    this.onEmpty = onEmpty;
    this.testHooks = testHooks;
  }
  code;
  isPublic;
  onEmpty;
  testHooks;
  clients = [null, null];
  host = 0;
  phase = "lobby";
  settings = { duration: 6, difficulty: "normal", stadium: "elite" };
  match = null;
  lastActivity = Date.now();
  endSent = false;
  snapCounter = 0;
  closed = false;
  get count() {
    return this.clients.filter(Boolean).length;
  }
  info() {
    const lp = (c) => c ? { slot: c.slot, name: c.name, team: c.team, kit: c.kit, ready: c.ready, connected: c.connected, controller: c.controller } : null;
    return { code: this.code, isPublic: this.isPublic, phase: this.phase, host: this.host, players: [lp(this.clients[0]), lp(this.clients[1])], settings: { ...this.settings } };
  }
  send(c, msg) {
    if (c?.ws && c.connected && c.ws.readyState === 1) c.ws.send(JSON.stringify(msg));
  }
  broadcast(msg) {
    const s = JSON.stringify(msg);
    for (const c of this.clients) if (c?.ws && c.connected && c.ws.readyState === 1) c.ws.send(s);
  }
  broadcastRoom() {
    this.broadcast({ t: "room", room: this.info() });
  }
  addClient(ws, id, name) {
    const slot = this.clients[0] ? this.clients[1] ? -1 : 1 : 0;
    if (slot < 0) return null;
    const other3 = this.clients[slot === 0 ? 1 : 0];
    const defaultTeam = slot === 0 ? "rma" : other3?.team === "fcb" ? "mci" : "fcb";
    const c = {
      id,
      ws,
      name: cleanName(name),
      token: (0, import_crypto.randomBytes)(16).toString("hex"),
      slot,
      team: defaultTeam,
      kit: "home",
      ready: false,
      connected: true,
      controller: "",
      prefs: { pass: "asistido", shot: "semi", autoSwitch: true },
      rematch: false,
      dropTimer: null
    };
    this.clients[slot] = c;
    if (!this.clients[this.host]) this.host = c.slot;
    this.lastActivity = Date.now();
    return c;
  }
  removeClient(c, reason) {
    if (this.clients[c.slot] !== c) return;
    if (c.dropTimer) clearTimeout(c.dropTimer);
    this.clients[c.slot] = null;
    if (this.match && !this.match.over) {
      this.match.humans[c.slot].connected = false;
      this.match.finish("forfeit", c.slot);
      this.sendEnd();
    }
    if (this.phase !== "lobby") {
      this.phase = "lobby";
      this.match = null;
    }
    for (const o of this.clients) if (o) o.ready = false;
    const other3 = this.clients[c.slot === 0 ? 1 : 0];
    if (other3) this.host = other3.slot;
    if (c.ws && c.connected) this.send(c, { t: "left", reason });
    if (this.count === 0) this.onEmpty(this);
    else this.broadcastRoom();
  }
  /** Conexión perdida: se guarda el hueco durante el periodo de gracia. */
  disconnect(c, graceMs) {
    if (this.clients[c.slot] !== c) return;
    c.connected = false;
    c.ws = null;
    if (this.match && !this.match.over) {
      this.match.humans[c.slot].connected = false;
      this.match.disconnectPause(c.slot);
    }
    if (c.dropTimer) clearTimeout(c.dropTimer);
    c.dropTimer = setTimeout(() => {
      c.dropTimer = null;
      if (!c.connected) this.removeClient(c, "timeout");
    }, graceMs);
    this.broadcastRoom();
  }
  reconnect(c, ws) {
    if (c.dropTimer) clearTimeout(c.dropTimer);
    c.dropTimer = null;
    if (c.ws && c.ws !== ws) {
      try {
        c.ws.close(4e3, "replaced");
      } catch {
      }
    }
    c.ws = ws;
    c.connected = true;
    this.lastActivity = Date.now();
    this.send(c, { t: "joined", code: this.code, token: c.token, slot: c.slot, room: this.info() });
    if (this.match && this.phase === "match") {
      const h = this.match.humans[c.slot];
      h.connected = true;
      h.queue = [];
      h.ack = 0;
      this.send(c, { t: "start", match: this.match.initFor(c.slot) });
      if (this.match.pause?.reason === "disconnect" && this.match.humans.every((h2) => !h2.present || h2.connected)) this.match.resume();
    } else if (this.phase === "results" && this.match?.result) {
      this.send(c, { t: "end", result: this.match.result });
    }
    this.broadcastRoom();
  }
  handle(c, msg) {
    this.lastActivity = Date.now();
    const m = this.match;
    switch (msg.t) {
      case "lobby": {
        if (this.phase !== "lobby") return;
        let changed = false;
        if (msg.team !== void 0 && isValidTeam(msg.team) && msg.team !== c.team) {
          c.team = msg.team;
          changed = true;
        }
        if (msg.kit === "home" || msg.kit === "away") {
          if (msg.kit !== c.kit) changed = true;
          c.kit = msg.kit;
        }
        if (typeof msg.controller === "string") c.controller = msg.controller.slice(0, 40);
        if (msg.name !== void 0) c.name = cleanName(msg.name);
        if (changed) c.ready = false;
        if (typeof msg.ready === "boolean") c.ready = msg.ready;
        this.broadcastRoom();
        return;
      }
      case "settings": {
        if (this.phase !== "lobby" || c.slot !== this.host) return;
        if (typeof msg.duration === "number" && DURATIONS.includes(msg.duration)) this.settings.duration = msg.duration;
        if (msg.difficulty && DIFFICULTIES.some((d) => d.id === msg.difficulty)) this.settings.difficulty = msg.difficulty;
        if (msg.stadium && STADIUMS.some((s) => s.id === msg.stadium)) this.settings.stadium = msg.stadium;
        for (const o of this.clients) if (o) o.ready = false;
        this.broadcastRoom();
        return;
      }
      case "prefs": {
        if (msg.pass && ASSISTS.includes(msg.pass)) c.prefs.pass = msg.pass;
        if (msg.shot && ASSISTS.includes(msg.shot)) c.prefs.shot = msg.shot;
        if (typeof msg.autoSwitch === "boolean") c.prefs.autoSwitch = msg.autoSwitch;
        if (m) m.setPrefs(c.slot, c.prefs);
        return;
      }
      case "start": {
        if (this.phase !== "lobby" || c.slot !== this.host) return;
        const [a, b] = this.clients;
        if (!a || !b || !a.connected || !b.connected) {
          this.send(c, { t: "error", code: "not_ready", msg: "Falta el segundo jugador" });
          return;
        }
        if (!a.ready || !b.ready) {
          this.send(c, { t: "error", code: "not_ready", msg: "Los dos jugadores deben estar preparados" });
          return;
        }
        this.startMatch();
        return;
      }
      case "rematch": {
        if (this.phase !== "results") return;
        c.rematch = true;
        this.broadcast({ t: "error", code: "info", msg: `${c.name} quiere la revancha` });
        if (this.clients.every((o) => o && o.rematch && o.connected)) this.startMatch();
        return;
      }
      case "tolobby": {
        if (this.phase !== "results") return;
        this.phase = "lobby";
        this.match = null;
        for (const o of this.clients) if (o) {
          o.ready = false;
          o.rematch = false;
        }
        this.broadcastRoom();
        return;
      }
      case "in":
        if (m && this.phase === "match") m.controller.onInputs(c.slot, msg.s, msg.i);
        return;
      case "act":
        if (m && this.phase === "match") m.controller.onAction(c.slot, msg.b, msg.e, msg.p, msg.x, msg.z, { k: msg.k, x2: msg.x2, z2: msg.z2 });
        return;
      case "pause":
        if (m && this.phase === "match") m.requestPause(c.slot);
        return;
      case "resume":
        if (m && this.phase === "match") m.resume();
        return;
      case "debug":
        if (this.testHooks && m) this.debug(m, msg);
        return;
    }
  }
  startMatch() {
    const [a, b] = this.clients;
    this.match = new Match({
      home: a.team,
      away: b.team,
      homeKit: a.kit,
      awayKit: b.kit,
      difficulty: this.settings.difficulty,
      duration: this.settings.duration,
      stadium: this.settings.stadium,
      humanNames: [a.name, b.name]
    });
    this.match.setPrefs(0, a.prefs);
    this.match.setPrefs(1, b.prefs);
    this.phase = "match";
    this.endSent = false;
    for (const c of this.clients) if (c) {
      c.rematch = false;
      c.ready = false;
    }
    this.broadcastRoom();
    for (const c of this.clients) if (c) this.send(c, { t: "start", match: this.match.initFor(c.slot) });
  }
  /** Un tick de simulación; devuelve true si hay que enviar snapshot. */
  step() {
    const m = this.match;
    if (!m || this.phase !== "match") return;
    m.step();
    if (++this.snapCounter % 2 === 0) {
      const snap = m.buildSnapshot();
      const body = JSON.stringify(snap).slice(1);
      for (const c of this.clients) {
        if (!c?.ws || !c.connected || c.ws.readyState !== 1) continue;
        if (c.ws.bufferedAmount > 512 * 1024) continue;
        c.ws.send('{"a":' + m.humans[c.slot].ack + "," + body);
      }
    }
    if (m.over && m.result && !this.endSent) this.sendEnd();
  }
  sendEnd() {
    const m = this.match;
    if (!m?.result || this.endSent) return;
    this.endSent = true;
    this.phase = "results";
    this.broadcast({ t: "end", result: m.result });
    this.broadcastRoom();
  }
  debug(m, msg) {
    const n = (k2, d = 0) => typeof msg[k2] === "number" ? msg[k2] : d;
    switch (msg.cmd) {
      case "giveBall": {
        const p = m.players[n("p")];
        if (!p) return;
        if (msg.x !== void 0) {
          p.x = n("x");
          p.z = n("z");
        }
        if (msg.rot !== void 0) p.rot = n("rot");
        m.phase = "play";
        m.restart = null;
        m.outT = -1;
        m.pendingRestart = null;
        for (const pl of m.players) pl.lock = 0;
        m.ball.owner = -1;
        m.ball.x = p.x + Math.cos(p.rot) * 0.4;
        m.ball.z = p.z + Math.sin(p.rot) * 0.4;
        m.ball.y = 0.11;
        m.gainPossession(p, false);
        return;
      }
      case "setBall":
        Object.assign(m.ball, { x: n("x"), y: n("y", 0.11), z: n("z"), vx: n("vx"), vy: n("vy"), vz: n("vz"), owner: -1, held: false });
        m.ball.prevX = m.ball.x;
        if (msg.kick) {
          m.ball.kickId++;
          m.ball.kickKind = "shot";
          m.ball.shotTeam = n("team");
          m.ball.lastTeam = n("team");
        }
        m.phase = "play";
        m.restart = null;
        return;
      case "setClock":
        m.clock = n("clock");
        if (msg.half === 2) m.half = 2;
        return;
      case "noGk":
        m.testNoGk = !!msg.on;
        return;
      case "clearArea": {
        const team = n("team");
        const gx = m.ownGoalX(team);
        for (const p of m.teamPlayers(team)) {
          if (p.i === n("keep", -1)) continue;
          p.x = gx - Math.sign(gx) * (6 + p.slot * 1.5);
          p.z = (p.slot % 2 ? 1 : -1) * (14 + p.slot * 0.8);
          p.vx = p.vz = 0;
        }
        return;
      }
    }
  }
};

// server/RoomManager.ts
var ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var RoomManager = class {
  rooms = /* @__PURE__ */ new Map();
  conns = /* @__PURE__ */ new Set();
  loopHandle = null;
  sweepHandle = null;
  heartbeat = null;
  nextTick = 0;
  graceMs;
  testHooks;
  ticks = 0;
  constructor(opts = {}) {
    this.graceMs = opts.graceMs ?? RECONNECT_GRACE_MS;
    this.testHooks = !!opts.testHooks;
  }
  start() {
    this.nextTick = performance.now();
    const loop = () => {
      const now = performance.now();
      let steps = 0;
      while (now >= this.nextTick && steps < 6) {
        for (const r of this.rooms.values()) {
          try {
            r.step();
          } catch (e) {
            console.error(`[sala ${r.code}] error en la simulaci\xF3n`, e);
          }
        }
        this.ticks++;
        this.nextTick += DT * 1e3;
        steps++;
      }
      if (now - this.nextTick > 250) this.nextTick = now;
      this.loopHandle = setTimeout(loop, Math.max(1, this.nextTick - performance.now()));
    };
    loop();
    this.sweepHandle = setInterval(() => this.sweep(), 3e4);
    this.heartbeat = setInterval(() => {
      for (const c of this.conns) {
        if (!c.alive) {
          c.ws.terminate();
          continue;
        }
        c.alive = false;
        try {
          c.ws.ping();
        } catch {
        }
      }
    }, 1e4);
  }
  stop() {
    if (this.loopHandle) clearTimeout(this.loopHandle);
    if (this.sweepHandle) clearInterval(this.sweepHandle);
    if (this.heartbeat) clearInterval(this.heartbeat);
  }
  newCode() {
    for (; ; ) {
      const bytes = (0, import_crypto2.randomBytes)(5);
      let code = "";
      for (const b of bytes) code += ALPHABET[b % ALPHABET.length];
      if (!this.rooms.has(code)) return code;
    }
  }
  createRoom(isPublic) {
    const code = this.newCode();
    const room = new Room(code, isPublic, (r) => this.closeRoom(r), this.testHooks);
    this.rooms.set(code, room);
    return room;
  }
  closeRoom(r) {
    r.closed = true;
    this.rooms.delete(r.code);
  }
  sweep() {
    const now = Date.now();
    for (const r of this.rooms.values()) {
      const active = r.clients.some((c) => c?.connected);
      if (!active && now - r.lastActivity > this.graceMs + 5e3) this.closeRoom(r);
      else if (r.phase !== "match" && now - r.lastActivity > IDLE_LOBBY_TTL_MS) {
        for (const c of r.clients) if (c) r.removeClient(c, "inactividad");
        this.closeRoom(r);
      }
    }
  }
  // ---------- Conexiones ----------
  handleConnection(ws) {
    const conn = { id: (0, import_crypto2.randomBytes)(6).toString("hex"), ws, room: null, client: null, msgCount: 0, msgWindow: Date.now(), alive: true };
    this.conns.add(conn);
    this.sendRaw(ws, { t: "welcome", v: PROTOCOL_VERSION, id: conn.id });
    ws.on("pong", () => conn.alive = true);
    ws.on("message", (data, isBinary) => {
      conn.alive = true;
      if (isBinary) return;
      const now = Date.now();
      if (now - conn.msgWindow > 1e3) {
        conn.msgWindow = now;
        conn.msgCount = 0;
      }
      if (++conn.msgCount > 400) return;
      let msg;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg !== "object" || typeof msg.t !== "string") return;
      try {
        this.onMessage(conn, msg);
      } catch (e) {
        console.error("error procesando mensaje", msg.t, e);
      }
    });
    ws.on("close", () => {
      this.conns.delete(conn);
      if (conn.room && conn.client && conn.client.ws === ws) conn.room.disconnect(conn.client, this.graceMs);
    });
    ws.on("error", () => {
    });
  }
  sendRaw(ws, msg) {
    if (ws.readyState === 1) ws.send(JSON.stringify(msg));
  }
  leaveCurrent(conn) {
    if (conn.room && conn.client) conn.room.removeClient(conn.client, "leave");
    conn.room = null;
    conn.client = null;
  }
  enter(conn, room, name) {
    const c = room.addClient(conn.ws, conn.id, name);
    if (!c) {
      this.sendRaw(conn.ws, { t: "error", code: "full", msg: "La sala est\xE1 llena" });
      return;
    }
    conn.room = room;
    conn.client = c;
    this.sendRaw(conn.ws, { t: "joined", code: room.code, token: c.token, slot: c.slot, room: room.info() });
    room.broadcastRoom();
  }
  onMessage(conn, msg) {
    switch (msg.t) {
      case "ping":
        this.sendRaw(conn.ws, { t: "pong", c: typeof msg.c === "number" ? msg.c : 0, s: Date.now() });
        return;
      case "create": {
        this.leaveCurrent(conn);
        const room = this.createRoom(!!msg.isPublic);
        this.enter(conn, room, cleanName(msg.name));
        return;
      }
      case "quick": {
        this.leaveCurrent(conn);
        let room;
        for (const r of this.rooms.values()) {
          if (r.isPublic && r.phase === "lobby" && r.count === 1 && r.clients.some((c) => c?.connected)) {
            room = r;
            break;
          }
        }
        this.enter(conn, room ?? this.createRoom(true), cleanName(msg.name));
        return;
      }
      case "join": {
        const code = String(msg.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
        const room = this.rooms.get(code);
        if (!room || room.closed) {
          this.sendRaw(conn.ws, { t: "error", code: "not_found", msg: "La sala no existe o ya se ha cerrado" });
          return;
        }
        if (conn.room === room) return;
        if (room.count >= 2) {
          this.sendRaw(conn.ws, { t: "error", code: "full", msg: "La sala est\xE1 llena" });
          return;
        }
        if (room.phase !== "lobby") {
          this.sendRaw(conn.ws, { t: "error", code: "in_progress", msg: "El partido ya ha comenzado" });
          return;
        }
        this.leaveCurrent(conn);
        this.enter(conn, room, cleanName(msg.name));
        return;
      }
      case "rejoin": {
        const code = String(msg.code ?? "").toUpperCase();
        const room = this.rooms.get(code);
        const c = room?.clients.find((x) => x && x.token === msg.token) ?? null;
        if (!room || !c) {
          this.sendRaw(conn.ws, { t: "error", code: "rejoin_failed", msg: "No se pudo recuperar la sesi\xF3n" });
          return;
        }
        if (conn.room && conn.room !== room) this.leaveCurrent(conn);
        conn.room = room;
        conn.client = c;
        room.reconnect(c, conn.ws);
        return;
      }
      case "leave":
        this.leaveCurrent(conn);
        this.sendRaw(conn.ws, { t: "left", reason: "leave" });
        return;
      default:
        if (conn.room && conn.client) conn.room.handle(conn.client, msg);
    }
  }
  stats() {
    let matches = 0;
    for (const r of this.rooms.values()) if (r.phase === "match") matches++;
    return { rooms: this.rooms.size, matches, connections: this.conns.size };
  }
};

// server/index.ts
var MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8"
};
function startServer(opts = {}) {
  const port = opts.port ?? Number(process.env.PORT ?? 3e3);
  const host = opts.host ?? process.env.HOST ?? "0.0.0.0";
  const publicDir = (0, import_path.resolve)(opts.publicDir ?? process.env.PUBLIC_DIR ?? (0, import_path.join)(__dirname, "public"));
  const manager = new RoomManager({ graceMs: opts.graceMs, testHooks: opts.testHooks ?? process.env.FE27_TEST_HOOKS === "1" });
  const cache = /* @__PURE__ */ new Map();
  const serveFile = (req, res, file) => {
    const st = (0, import_fs.statSync)(file);
    let entry = cache.get(file);
    if (!entry || entry.mtime !== st.mtimeMs) {
      const raw = (0, import_fs.readFileSync)(file);
      const type = MIME[(0, import_path.extname)(file)] ?? "application/octet-stream";
      const gz = /text|javascript|json|svg/.test(type) && raw.length > 1024 ? (0, import_zlib.gzipSync)(raw) : null;
      entry = { raw, gz, type, mtime: st.mtimeMs };
      cache.set(file, entry);
    }
    const headers = {
      "Content-Type": entry.type,
      "Cache-Control": file.endsWith(".html") ? "no-cache" : "public, max-age=3600",
      "X-Content-Type-Options": "nosniff"
    };
    const acceptGz = /\bgzip\b/.test(String(req.headers["accept-encoding"] ?? ""));
    if (entry.gz && acceptGz) {
      headers["Content-Encoding"] = "gzip";
      headers["Vary"] = "Accept-Encoding";
      res.writeHead(200, headers);
      res.end(entry.gz);
    } else {
      res.writeHead(200, headers);
      res.end(entry.raw);
    }
  };
  const server = (0, import_http.createServer)((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname === "/health") {
      res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
      res.end(JSON.stringify({ ok: true, uptime: Math.round(process.uptime()), ...manager.stats() }));
      return;
    }
    let path = decodeURIComponent(url.pathname);
    if (path === "/" || !(0, import_path.extname)(path)) path = "/index.html";
    const file = (0, import_path.normalize)((0, import_path.join)(publicDir, path));
    if (!file.startsWith(publicDir)) {
      res.writeHead(403);
      res.end();
      return;
    }
    if ((0, import_fs.existsSync)(file) && (0, import_fs.statSync)(file).isFile()) {
      serveFile(req, res, file);
      return;
    }
    const index = (0, import_path.join)(publicDir, "index.html");
    if ((0, import_fs.existsSync)(index) && !(0, import_path.extname)(url.pathname)) {
      serveFile(req, res, index);
      return;
    }
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end('No encontrado. \xBFHas ejecutado "npm run build"?');
  });
  const wss = new import_websocket_server.default({ noServer: true, maxPayload: 16 * 1024 });
  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname !== "/ws") {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => manager.handleConnection(ws));
  });
  manager.start();
  server.listen(port, host, () => {
    if (!opts.quiet) {
      const addr = server.address();
      const p = typeof addr === "object" && addr ? addr.port : port;
      console.log(`
\u26BD FOOTBALL ELITE 27 \u2014 servidor en marcha`);
      console.log(`   Local:      http://localhost:${p}`);
      console.log(`   WebSocket:  ws://localhost:${p}/ws`);
      for (const list of Object.values((0, import_os.networkInterfaces)())) {
        for (const ni of list ?? []) if (ni.family === "IPv4" && !ni.internal) console.log(`   Red local:  http://${ni.address}:${p}  (otro ordenador de tu misma red)`);
      }
      console.log(`   Cliente:    ${publicDir}`);
      console.log(`   Para jugar por Internet, lee README.md (secci\xF3n "Jugar online").
`);
    }
  });
  const close = () => new Promise((res) => {
    manager.stop();
    for (const c of wss.clients) c.terminate();
    wss.close();
    server.close(() => res());
  });
  return { server, manager, close };
}
if (require.main === module) {
  const s = startServer();
  const shutdown = () => {
    console.log("Cerrando servidor\u2026");
    s.close().then(() => process.exit(0));
    setTimeout(() => process.exit(0), 2e3).unref();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  startServer
});
//# sourceMappingURL=server.js.map
